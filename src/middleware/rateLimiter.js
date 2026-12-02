const rateLimit = require("express-rate-limit");

/**
 * Limits repeated submissions to POST /api/contact (5 requests per IP per 15 minutes).
 */
const contactRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: 429,
    message: {
        success: false,
        message: "Too many submissions. Please try again later."
    }
});

/**
 * Limits failed admin login attempts (5 failed attempts per IP per 15 minutes).
 */
const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: 429,
    message: {
        success: false,
        message: "Too many login attempts. Please try again later."
    }
});

/**
 * Limits requests to /api/admin (100 requests per IP per 15 minutes).
 */
const adminRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: 429,
    message: {
        success: false,
        message: "Too many admin requests. Please try again later."
    }
});

/**
 * Limits requests to GET /api/auth/csrf-token (30 requests per IP per 15 minutes).
 */
const csrfRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: 429,
    message: {
        success: false,
        message: "Too many security token requests. Please try again later."
    }
});

module.exports = {
    contactRateLimiter,
    loginRateLimiter,
    adminRateLimiter,
    csrfRateLimiter
};
