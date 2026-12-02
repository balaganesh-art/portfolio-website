require("dotenv").config();

const path = require("path");
const express = require("express");
const helmet = require("helmet");
const mongoose = require("mongoose");
const connectDB = require("./src/config/db");
const { assertValidSessionSecret, createSessionMiddleware } = require("./src/config/session");
const projectRoutes = require("./src/routes/projectRoutes");
const contactRoutes = require("./src/routes/contactRoutes");
const createAuthRouter = require("./src/routes/authRoutes");
const adminRoutes = require("./src/routes/adminRoutes");
const { parseAppOrigin } = require("./src/middleware/csrf");
const noStore = require("./src/middleware/noStore");
const { adminRateLimiter } = require("./src/middleware/rateLimiter");
const { notFoundHandler, errorHandler } = require("./src/middleware/errorHandler");

const PORT = process.env.PORT || 3000;
const MAX_TRUSTED_PROXY_HOPS = 10;
const DEFAULT_SHUTDOWN_TIMEOUT_MS = 10000;

/**
 * Parses TRUST_PROXY safely: unset/0/false -> false; integer 1..10 -> hop count.
 */
function resolveTrustProxy(rawValue) {
    if (arguments.length === 0) {
        rawValue = process.env.TRUST_PROXY;
    }
    if (rawValue === undefined) {
        return false;
    }

    if (typeof rawValue === "boolean") {
        if (rawValue === false) {
            return false;
        }
        throw new Error(
            "Server configuration error: TRUST_PROXY cannot be true. Use 0/false or an integer hop count from 1 to 10."
        );
    }

    if (typeof rawValue === "number") {
        if (!Number.isInteger(rawValue)) {
            throw new Error(
                "Server configuration error: TRUST_PROXY must be 0, false, or an integer hop count from 1 to 10."
            );
        }
        if (rawValue === 0) {
            return false;
        }
        if (rawValue < 1 || rawValue > MAX_TRUSTED_PROXY_HOPS) {
            throw new Error(
                `Server configuration error: TRUST_PROXY hop count must be between 1 and ${MAX_TRUSTED_PROXY_HOPS}.`
            );
        }
        return rawValue;
    }

    if (typeof rawValue !== "string") {
        throw new Error(
            "Server configuration error: TRUST_PROXY must be 0, false, or an integer hop count from 1 to 10."
        );
    }

    const trimmed = rawValue.trim();
    if (!trimmed || trimmed === "0" || trimmed.toLowerCase() === "false") {
        return false;
    }

    if (!/^\d+$/.test(trimmed)) {
        throw new Error(
            "Server configuration error: TRUST_PROXY must be 0, false, or an integer hop count from 1 to 10."
        );
    }

    const hops = Number.parseInt(trimmed, 10);
    if (hops < 1 || hops > MAX_TRUSTED_PROXY_HOPS) {
        throw new Error(
            `Server configuration error: TRUST_PROXY hop count must be between 1 and ${MAX_TRUSTED_PROXY_HOPS}.`
        );
    }

    return hops;
}

function createApp(sessionMiddleware, options = {}) {
    if (typeof sessionMiddleware !== "function") {
        throw new Error("Session middleware is required to create the Express app.");
    }
    if (options !== undefined && (options === null || typeof options !== "object" || Array.isArray(options))) {
        throw new Error("Server configuration error: createApp options must be an object.");
    }

    const app = express();
    const isProduction = process.env.NODE_ENV === "production";
    const trustProxy =
        options.trustProxy !== undefined
            ? resolveTrustProxy(options.trustProxy)
            : resolveTrustProxy();

    // Disable Express framework fingerprinting header
    app.disable("x-powered-by");

    // Apply validated proxy hop configuration (false for direct connections, 1..10 behind reverse proxies)
    app.set("trust proxy", trustProxy);

    // Set HTTP security headers and Content Security Policy
    app.use(
        helmet({
            contentSecurityPolicy: {
                directives: {
                    defaultSrc: ["'self'"],
                    scriptSrc: ["'self'"],
                    styleSrc: ["'self'", "https://fonts.googleapis.com"],
                    fontSrc: ["'self'", "https://fonts.gstatic.com"],
                    imgSrc: ["'self'", "data:", "https:"],
                    connectSrc: ["'self'"],
                    upgradeInsecureRequests: isProduction ? [] : null
                }
            }
        })
    );

    // Parse incoming JSON request bodies safely
    app.use(express.json({ limit: "10kb" }));

    // Health check endpoint (returns 503 when MongoDB is not connected)
    app.get("/api/health", (req, res) => {
        const isDatabaseConnected =
            Boolean(mongoose.connection) && mongoose.connection.readyState === 1;

        if (!isDatabaseConnected) {
            return res.status(503).json({
                success: false,
                message: "Service unavailable: database is not connected."
            });
        }

        res.status(200).json({
            success: true,
            message: "Portfolio backend is running"
        });
    });

    // Public API routes
    app.use("/api/projects", projectRoutes);
    app.use("/api/contact", contactRoutes);

    // Private authentication routes (no-store + per-route rate limiters ahead of session lookup)
    app.use("/api/auth", noStore, createAuthRouter(sessionMiddleware));

    // Private admin routes (no-store + rate limit + session + auth + mutation CSRF)
    app.use("/api/admin", noStore, adminRateLimiter, sessionMiddleware, adminRoutes);

    // Catch unmatched /api/* endpoints with a JSON 404
    app.use("/api", notFoundHandler);

    // Serve frontend files exclusively from the public folder
    app.use(express.static(path.join(__dirname, "public")));

    // Fallback for unmatched non-API routes
    app.use((req, res) => {
        res.status(404).type("text").send("Not Found");
    });

    // Central error handler
    app.use(errorHandler);

    return app;
}

/**
 * Closes Mongoose only if it is currently connected or connecting.
 */
async function closeMongooseIfConnected() {
    const state = mongoose.connection ? mongoose.connection.readyState : 0;
    if (state === 1 || state === 2) {
        await mongoose.connection.close();
    }
}

/**
 * Starts HTTP server and resolves only once the port is successfully bound.
 */
function listenAsync(app, port) {
    return new Promise((resolve, reject) => {
        let settled = false;
        const server = app.listen(port, (error) => {
            if (settled) {
                return;
            }
            settled = true;
            if (error) {
                reject(error);
                return;
            }
            resolve(server);
        });
    });
}

async function startServer(options = {}) {
    const targetPort = options.port !== undefined ? options.port : PORT;
    const connect = options.connectDB || connectDB;
    const getMongoClient = options.getMongoClient || (() => mongoose.connection.getClient());
    const closeDb = options.closeDB || closeMongooseIfConnected;
    const buildSessionMiddleware = options.createSessionMiddleware || createSessionMiddleware;

    try {
        const trustProxy =
            options.trustProxy !== undefined
                ? resolveTrustProxy(options.trustProxy)
                : resolveTrustProxy();
        assertValidSessionSecret(process.env.SESSION_SECRET);
        parseAppOrigin(process.env.APP_ORIGIN);

        await connect();

        const sessionMiddleware = buildSessionMiddleware(getMongoClient());
        const app = createApp(sessionMiddleware, { trustProxy });
        const server = await listenAsync(app, targetPort);

        const address = server.address();
        const boundPort = address && typeof address === "object" ? address.port : targetPort;
        console.log(`Server is running at http://localhost:${boundPort}`);

        return server;
    } catch (error) {
        try {
            await closeDb();
        } catch (closeError) {
            console.error(
                `Failed to close MongoDB connection during startup cleanup: ${closeError.message}`
            );
        }
        throw error;
    }
}

/**
 * Creates a deduplicated graceful shutdown handler for SIGTERM/SIGINT signals.
 */
function createShutdownHandler({
    server,
    closeDB = closeMongooseIfConnected,
    timeoutMs = DEFAULT_SHUTDOWN_TIMEOUT_MS,
    onExit = (code) => process.exit(code)
}) {
    let shutdownPromise = null;

    return function handleShutdown(signal) {
        if (shutdownPromise) {
            return shutdownPromise;
        }

        console.log(`Received ${signal}. Starting graceful shutdown...`);

        shutdownPromise = (async () => {
            let timedOut = false;
            let exitCode = 0;

            const timeoutHandle = setTimeout(() => {
                timedOut = true;
                console.error(`Graceful shutdown timed out after ${timeoutMs}ms. Forcing exit.`);
                if (server && typeof server.closeAllConnections === "function") {
                    server.closeAllConnections();
                }
                onExit(1);
            }, timeoutMs);

            if (typeof timeoutHandle.unref === "function") {
                timeoutHandle.unref();
            }

            try {
                if (server && server.listening) {
                    await new Promise((resolve, reject) => {
                        server.close((error) => {
                            if (error) {
                                reject(error);
                                return;
                            }
                            resolve();
                        });
                    });
                }

                await closeDB();
                console.log("HTTP server and MongoDB connections closed cleanly.");
            } catch (error) {
                exitCode = 1;
                console.error(
                    `Error during graceful shutdown: ${error && error.message ? error.message : "Unknown error."}`
                );
            } finally {
                clearTimeout(timeoutHandle);
            }

            if (!timedOut) {
                onExit(exitCode);
            }
        })();

        return shutdownPromise;
    };
}

if (require.main === module) {
    startServer()
        .then((server) => {
            const handleShutdown = createShutdownHandler({ server });
            process.on("SIGTERM", () => handleShutdown("SIGTERM"));
            process.on("SIGINT", () => handleShutdown("SIGINT"));
        })
        .catch((error) => {
            console.error(
                `Server startup failed: ${error && error.message ? error.message : "Unknown error."}`
            );
            process.exit(1);
        });
}

module.exports = {
    createApp,
    resolveTrustProxy,
    closeMongooseIfConnected,
    listenAsync,
    createShutdownHandler,
    startServer
};
