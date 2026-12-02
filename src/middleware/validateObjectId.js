const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

/**
 * Validates that req.params.id is a 24-character hexadecimal MongoDB ObjectId.
 */
function validateObjectId(req, res, next) {
    const id = req.params && req.params.id;

    if (typeof id !== "string" || !OBJECT_ID_REGEX.test(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid resource identifier."
        });
    }

    next();
}

module.exports = validateObjectId;
