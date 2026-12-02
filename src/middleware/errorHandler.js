/**
 * Handles unmatched /api/* routes with a JSON 404 response.
 */
function notFoundHandler(req, res) {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
}

/**
 * Central Express error handler returning clean JSON without leaking secrets.
 */
function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    // Handle oversized request bodies rejected by express.json({ limit })
    if (err.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request payload is too large."
        });
    }

    // Handle malformed JSON request bodies sent by express.json()
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload."
        });
    }

    // Handle Mongoose validation errors
    if (err.name === "ValidationError") {
        const errors = {};
        for (const [field, detail] of Object.entries(err.errors)) {
            errors[field] = detail.message;
        }
        return res.status(400).json({
            success: false,
            message: "Validation failed.",
            errors
        });
    }

    // Handle invalid Mongoose ObjectId cast errors
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid resource identifier."
        });
    }

    // Handle MongoDB duplicate key errors
    if (err.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "Duplicate record already exists."
        });
    }

    const rawStatus = err.statusCode || err.status;
    const statusCode =
        Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
            ? rawStatus
            : 500;

    if (statusCode >= 500) {
        console.error(`Server error: ${err.message}`);
    }

    const message =
        statusCode < 500 && err.message
            ? err.message
            : "Internal server error.";

    res.status(statusCode).json({
        success: false,
        message
    });
}

module.exports = {
    notFoundHandler,
    errorHandler
};
