const session = require("express-session");
const { MongoStore } = require("connect-mongo");

const SESSION_COOKIE_NAME = "portfolio.sid";
const SESSION_TTL_SECONDS = 2 * 60 * 60;
const MIN_SECRET_UNIQUE_CHARS = 8;
const INSECURE_SECRET_PATTERNS = [
    "replace-with-a-64-byte-random-hex-string",
    "replace-with",
    "changeme",
    "your-secret",
    "your_secret",
    "placeholder",
    "example",
    "default-secret",
    "default_secret",
    "session-secret",
    "test-secret",
    "supersecret",
    "password"
];

/**
 * Returns shared session cookie options for creation and clearing.
 */
function getSessionCookieOptions() {
    return {
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.NODE_ENV === "production",
        maxAge: SESSION_TTL_SECONDS * 1000,
        path: "/"
    };
}

/**
 * Validates a session secret without mutating or printing the secret value.
 */
function assertValidSessionSecret(secret) {
    if (typeof secret !== "string") {
        throw new Error(
            "Session configuration error: SESSION_SECRET must be set in .env and be at least 32 characters."
        );
    }

    const trimmed = secret.trim();
    if (trimmed.length < 32) {
        throw new Error(
            "Session configuration error: SESSION_SECRET must be set in .env and be at least 32 characters."
        );
    }

    const lower = trimmed.toLowerCase();
    if (INSECURE_SECRET_PATTERNS.some((pattern) => lower.includes(pattern))) {
        throw new Error(
            "Session configuration error: SESSION_SECRET cannot use a placeholder or predictable value."
        );
    }

    if (new Set(lower).size < MIN_SECRET_UNIQUE_CHARS) {
        throw new Error(
            "Session configuration error: SESSION_SECRET is too weak or repetitive. Use a cryptographically random secret."
        );
    }

    return secret;
}

/**
 * Ensures SESSION_SECRET exists, is strong, and is not a placeholder before DB connection.
 */
function validateSessionSecret() {
    try {
        return assertValidSessionSecret(process.env.SESSION_SECRET);
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}

/**
 * Builds express-session middleware using the existing Mongoose MongoClient.
 */
function createSessionMiddleware(mongoClient) {
    const secret = validateSessionSecret();

    if (!mongoClient) {
        throw new Error("A connected MongoDB client is required for session storage.");
    }

    return session({
        name: SESSION_COOKIE_NAME,
        secret,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            client: mongoClient,
            collectionName: "sessions",
            ttl: SESSION_TTL_SECONDS,
            touchAfter: 300
        }),
        cookie: getSessionCookieOptions()
    });
}

module.exports = {
    SESSION_COOKIE_NAME,
    SESSION_TTL_SECONDS,
    getSessionCookieOptions,
    assertValidSessionSecret,
    validateSessionSecret,
    createSessionMiddleware
};
