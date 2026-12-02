const crypto = require("crypto");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Parses and strictly validates an optional configured APP_ORIGIN (http/https origin only).
 */
function parseAppOrigin(rawOrigin) {
    if (arguments.length === 0) {
        rawOrigin = process.env.APP_ORIGIN;
    }
    if (rawOrigin === undefined || rawOrigin === null) {
        return "";
    }

    if (typeof rawOrigin !== "string") {
        throw new Error("CSRF configuration error: APP_ORIGIN must be a valid HTTP or HTTPS origin URL.");
    }

    const trimmed = rawOrigin.trim();
    if (!trimmed) {
        return "";
    }

    let parsed;
    try {
        parsed = new URL(trimmed);
    } catch {
        throw new Error("CSRF configuration error: APP_ORIGIN must be a valid HTTP or HTTPS origin URL.");
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("CSRF configuration error: APP_ORIGIN must use the http:// or https:// protocol.");
    }

    if (
        !parsed.origin ||
        parsed.origin === "null" ||
        parsed.username ||
        parsed.password ||
        (parsed.pathname && parsed.pathname !== "/") ||
        parsed.search ||
        parsed.hash
    ) {
        throw new Error(
            "CSRF configuration error: APP_ORIGIN must contain only scheme, host, and optional port (no path, credentials, or query)."
        );
    }

    return parsed.origin;
}

/**
 * Validates APP_ORIGIN during server startup when configured.
 */
function validateAppOrigin() {
    try {
        return parseAppOrigin(process.env.APP_ORIGIN);
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}

/**
 * Resolves the expected same-origin string for Origin/Referer checks.
 */
function getExpectedOrigin(req) {
    if (process.env.APP_ORIGIN !== undefined && String(process.env.APP_ORIGIN).trim() !== "") {
        try {
            return parseAppOrigin(process.env.APP_ORIGIN);
        } catch {
            return "";
        }
    }

    const host = req.get("host");
    if (!host) {
        return "";
    }

    return `${req.protocol}://${host}`;
}

/**
 * Validates Origin/Referer headers when present against the expected same-origin.
 */
function isValidSameOrigin(req) {
    const expectedOrigin = getExpectedOrigin(req);
    if (!expectedOrigin) {
        return false;
    }

    const originHeader = req.get("origin");
    if (originHeader !== undefined) {
        if (!originHeader || originHeader === "null") {
            return false;
        }
        try {
            return new URL(originHeader).origin === expectedOrigin;
        } catch {
            return false;
        }
    }

    const refererHeader = req.get("referer");
    if (refererHeader !== undefined) {
        if (!refererHeader) {
            return false;
        }
        try {
            return new URL(refererHeader).origin === expectedOrigin;
        } catch {
            return false;
        }
    }

    return true;
}

/**
 * Ensures the active session holds a cryptographically random CSRF token.
 */
function ensureCsrfToken(req) {
    if (!req.session) {
        throw new Error("Session is required for CSRF token generation.");
    }
    if (typeof req.session.csrfToken !== "string" || !req.session.csrfToken) {
        req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    }
    return req.session.csrfToken;
}

/**
 * Verifies same-origin (when headers are sent) and constant-time X-CSRF-Token header.
 */
function verifyCsrf(req, res, next) {
    if (!isValidSameOrigin(req)) {
        return res.status(403).json({
            success: false,
            message: "Invalid request origin."
        });
    }

    const sessionToken =
        req.session && typeof req.session.csrfToken === "string"
            ? req.session.csrfToken
            : "";
    const providedToken = req.get("x-csrf-token");

    if (!sessionToken || typeof providedToken !== "string" || !providedToken) {
        return res.status(403).json({
            success: false,
            message: "Invalid or missing CSRF token."
        });
    }

    const expectedBuf = Buffer.from(sessionToken, "utf8");
    const providedBuf = Buffer.from(providedToken, "utf8");

    if (expectedBuf.length !== providedBuf.length) {
        return res.status(403).json({
            success: false,
            message: "Invalid or missing CSRF token."
        });
    }

    if (!crypto.timingSafeEqual(expectedBuf, providedBuf)) {
        return res.status(403).json({
            success: false,
            message: "Invalid or missing CSRF token."
        });
    }

    next();
}

/**
 * Enforces verifyCsrf on all state-changing methods while allowing GET, HEAD, and OPTIONS.
 */
function verifyCsrfOnMutations(req, res, next) {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
        return next();
    }

    return verifyCsrf(req, res, next);
}

module.exports = {
    parseAppOrigin,
    validateAppOrigin,
    ensureCsrfToken,
    verifyCsrf,
    verifyCsrfOnMutations
};
