const mongoose = require("mongoose");
const Admin = require("../models/Admin");
const { SESSION_COOKIE_NAME, getSessionCookieOptions } = require("../config/session");

/**
 * Verifies that the session belongs to an existing, active admin account.
 */
async function requireAuth(req, res, next) {
    const adminId = req.session && req.session.adminId;

    if (typeof adminId !== "string" || !mongoose.Types.ObjectId.isValid(adminId)) {
        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });
    }

    const admin = await Admin.findById(adminId)
        .select("email isActive")
        .lean();

    if (!admin || !admin.isActive) {
        if (req.session) {
            await new Promise((resolve) => {
                req.session.destroy(() => resolve());
            });
        }
        const { maxAge, ...clearOptions } = getSessionCookieOptions();
        res.clearCookie(SESSION_COOKIE_NAME, clearOptions);

        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });
    }

    req.admin = {
        id: String(admin._id),
        email: admin.email
    };
    next();
}

module.exports = requireAuth;
