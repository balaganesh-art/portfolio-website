const express = require("express");
const { loginRateLimiter, csrfRateLimiter } = require("../middleware/rateLimiter");
const { verifyCsrf } = require("../middleware/csrf");
const requireAuth = require("../middleware/requireAuth");
const {
    getCsrfToken,
    login,
    logout,
    getCurrentAdmin
} = require("../controllers/authController");

/**
 * Creates the authentication router with per-route rate limiters placed before session lookup.
 */
function createAuthRouter(sessionMiddleware) {
    if (typeof sessionMiddleware !== "function") {
        throw new Error("Session middleware is required for authentication routes.");
    }

    const router = express.Router();

    router.get("/csrf-token", csrfRateLimiter, sessionMiddleware, getCsrfToken);
    router.post("/login", loginRateLimiter, sessionMiddleware, verifyCsrf, login);
    router.post("/logout", sessionMiddleware, requireAuth, verifyCsrf, logout);
    router.get("/me", sessionMiddleware, requireAuth, getCurrentAdmin);

    return router;
}

module.exports = createAuthRouter;
