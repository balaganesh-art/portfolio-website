const ALLOWED_STATUSES = new Set(["new", "read", "replied"]);
const ALLOWED_QUERY_KEYS = new Set(["page", "limit", "status"]);
const POSITIVE_INT_REGEX = /^\d+$/;
const MAX_PAGE = 10000;
const MAX_LIMIT = 50;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

/**
 * Validates and normalizes pagination and status query params for GET /api/admin/messages.
 */
function validateMessageListQuery(req, res, next) {
    const query = req.query && typeof req.query === "object" && !Array.isArray(req.query)
        ? req.query
        : {};

    const unexpectedKeys = Object.keys(query).filter(key => !ALLOWED_QUERY_KEYS.has(key));
    if (unexpectedKeys.length > 0) {
        return res.status(400).json({
            success: false,
            message: "Unexpected query parameters are not allowed."
        });
    }

    const errors = {};

    let page = DEFAULT_PAGE;
    let limit = DEFAULT_LIMIT;
    let status = "";

    if (query.page !== undefined) {
        if (typeof query.page !== "string" || !POSITIVE_INT_REGEX.test(query.page.trim())) {
            errors.page = "Page must be a positive integer.";
        } else {
            const parsedPage = Number.parseInt(query.page.trim(), 10);
            if (parsedPage < 1 || parsedPage > MAX_PAGE) {
                errors.page = `Page must be between 1 and ${MAX_PAGE}.`;
            } else {
                page = parsedPage;
            }
        }
    }

    if (query.limit !== undefined) {
        if (typeof query.limit !== "string" || !POSITIVE_INT_REGEX.test(query.limit.trim())) {
            errors.limit = "Limit must be a positive integer.";
        } else {
            const parsedLimit = Number.parseInt(query.limit.trim(), 10);
            if (parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
                errors.limit = `Limit must be between 1 and ${MAX_LIMIT}.`;
            } else {
                limit = parsedLimit;
            }
        }
    }

    if (query.status !== undefined) {
        if (typeof query.status !== "string") {
            errors.status = "Status must be a valid string.";
        } else {
            const normalizedStatus = query.status.trim().toLowerCase();
            if (normalizedStatus && !ALLOWED_STATUSES.has(normalizedStatus)) {
                errors.status = "Status must be one of: new, read, replied.";
            } else {
                status = normalizedStatus;
            }
        }
    }

    if (Object.keys(errors).length > 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid query parameters.",
            errors
        });
    }

    req.messageListQuery = {
        page,
        limit,
        status
    };
    next();
}

/**
 * Validates PATCH /api/admin/messages/:id/status body against allowed status values.
 */
function validateMessageStatusUpdate(req, res, next) {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? req.body
        : {};

    const rawStatus = typeof body.status === "string" ? body.status.trim().toLowerCase() : "";

    if (!ALLOWED_STATUSES.has(rawStatus)) {
        return res.status(400).json({
            success: false,
            message: "Status must be one of: new, read, replied."
        });
    }

    req.validatedStatus = rawStatus;
    next();
}

module.exports = {
    ALLOWED_STATUSES,
    validateMessageListQuery,
    validateMessageStatusUpdate
};
