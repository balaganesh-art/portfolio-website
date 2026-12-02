const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const Admin = require("../models/Admin");
const { SESSION_COOKIE_NAME, getSessionCookieOptions } = require("../config/session");
const { ensureCsrfToken } = require("../middleware/csrf");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(crypto.randomBytes(32).toString("hex"), 12);

function regenerateSession(req) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err) {
                reject(err);
                return;
            }
            resolve();
        });
    });
}

function destroySession(req) {
    return new Promise((resolve, reject) => {
        req.session.destroy((err) => {
            if (err) {
                reject(err);
                return;
            }
            resolve();
        });
    });
}

/**
 * Issues a session-bound CSRF token for auth and admin mutations.
 */
function getCsrfToken(req, res) {
    const csrfToken = ensureCsrfToken(req);

    res.status(200).json({
        success: true,
        csrfToken
    });
}

/**
 * Authenticates the admin user and regenerates the session ID on success.
 */
async function login(req, res) {
    const body = req.body && typeof req.body === "object" ? req.body : {};

    const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!rawEmail || !password) {
        return res.status(400).json({
            success: false,
            message: "Email and password are required."
        });
    }

    if (rawEmail.length > 254 || !EMAIL_REGEX.test(rawEmail)) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password."
        });
    }

    const admin = await Admin.findOne({ email: rawEmail }).select("+passwordHash");
    const hashToCompare = admin ? admin.passwordHash : DUMMY_PASSWORD_HASH;
    const isPasswordValid = await bcrypt.compare(password, hashToCompare);

    if (!admin || !admin.isActive || !isPasswordValid) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password."
        });
    }

    await Admin.updateOne(
        { _id: admin._id },
        { $set: { lastLoginAt: new Date() } }
    );

    await regenerateSession(req);
    req.session.adminId = admin._id.toString();
    const csrfToken = ensureCsrfToken(req);

    res.status(200).json({
        success: true,
        message: "Logged in successfully.",
        data: {
            email: admin.email,
            csrfToken
        }
    });
}

/**
 * Destroys the active admin session and clears the session cookie.
 */
async function logout(req, res) {
    await destroySession(req);

    const { maxAge, ...clearOptions } = getSessionCookieOptions();
    res.clearCookie(SESSION_COOKIE_NAME, clearOptions);

    res.status(200).json({
        success: true,
        message: "Logged out successfully."
    });
}

/**
 * Returns the currently authenticated admin's basic info.
 */
function getCurrentAdmin(req, res) {
    res.status(200).json({
        success: true,
        data: {
            email: req.admin.email
        }
    });
}

module.exports = {
    getCsrfToken,
    login,
    logout,
    getCurrentAdmin
};
