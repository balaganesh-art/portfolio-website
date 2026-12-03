const Project = require("../models/Project");

const ALLOWED_ART_THEMES = new Set(["art-one", "art-two", "art-three"]);
const ALLOWED_PROJECT_FIELDS = new Set([
    "title",
    "shortLabel",
    "category",
    "description",
    "tags",
    "artTheme",
    "displayOrder",
    "liveUrl",
    "repoUrl",
    "imageUrl",
    "featured"
]);

function isOptionalHttpUrl(value) {
    return Project.isOptionalHttpUrl(value);
}

function isSafeImagePathOrHttpUrl(value) {
    return Project.isSafeImagePathOrHttpUrl(value);
}

/**
 * Rejects any unexpected query parameters on GET /api/admin/projects.
 */
function validateProjectListQuery(req, res, next) {
    const query = req.query && typeof req.query === "object" && !Array.isArray(req.query)
        ? req.query
        : {};

    if (Object.keys(query).length > 0) {
        return res.status(400).json({
            success: false,
            message: "Unexpected query parameters are not allowed."
        });
    }

    next();
}

function validateStringField(value, fieldLabel, minLen, maxLen) {
    if (typeof value !== "string") {
        return { error: `${fieldLabel} must be a string.` };
    }
    const trimmed = value.trim();
    if (trimmed.length < minLen || trimmed.length > maxLen) {
        return {
            error: `${fieldLabel} must be between ${minLen} and ${maxLen} characters.`
        };
    }
    return { value: trimmed };
}

function validateUrlField(value, fieldLabel) {
    if (typeof value !== "string") {
        return { error: `${fieldLabel} must be a string.` };
    }
    const trimmed = value.trim();
    if (trimmed.length > 500) {
        return { error: `${fieldLabel} cannot exceed 500 characters.` };
    }
    if (!isOptionalHttpUrl(trimmed)) {
        return { error: `${fieldLabel} must start with http:// or https://` };
    }
    return { value: trimmed };
}

function validateImageUrlField(value, fieldLabel) {
    if (typeof value !== "string") {
        return { error: `${fieldLabel} must be a string.` };
    }
    const trimmed = value.trim();
    if (trimmed.length > 500) {
        return { error: `${fieldLabel} cannot exceed 500 characters.` };
    }
    if (!isSafeImagePathOrHttpUrl(trimmed)) {
        return { error: `${fieldLabel} must start with http://, https://, or /images/` };
    }
    return { value: trimmed };
}

function validateOptionalCategoryField(value) {
    if (typeof value !== "string") {
        return { error: "Category must be a string." };
    }
    const trimmed = value.trim();
    if (/[\r\n]/.test(trimmed)) {
        return { error: "Category cannot contain line breaks." };
    }
    if (trimmed.length > 80) {
        return { error: "Category cannot exceed 80 characters." };
    }
    return { value: trimmed };
}

function validateTagsField(value) {
    if (!Array.isArray(value)) {
        return { error: "Tags must be an array of strings." };
    }
    if (value.length > 15) {
        return { error: "A project cannot have more than 15 tags." };
    }
    const sanitized = [];
    for (const item of value) {
        if (typeof item !== "string") {
            return { error: "Each tag must be a string." };
        }
        const trimmed = item.trim();
        if (!trimmed || trimmed.length > 30) {
            return { error: "Each tag must be between 1 and 30 characters." };
        }
        sanitized.push(trimmed);
    }
    return { value: sanitized };
}

/**
 * Shared validator for project creation (POST) and partial updates (PATCH).
 */
function validateProjectBody(req, res, next, { isPartial }) {
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({
            success: false,
            message: "Request body must be a JSON object."
        });
    }

    const keys = Object.keys(req.body);
    const unexpectedKeys = keys.filter(
        (key) => key.startsWith("$") || !ALLOWED_PROJECT_FIELDS.has(key)
    );

    if (unexpectedKeys.length > 0) {
        return res.status(400).json({
            success: false,
            message: "Unexpected or invalid fields are not allowed."
        });
    }

    if (isPartial && keys.length === 0) {
        return res.status(400).json({
            success: false,
            message: "At least one valid project field must be provided."
        });
    }

    const errors = {};
    const validated = {};

    if (!isPartial || Object.prototype.hasOwnProperty.call(req.body, "title")) {
        const result = validateStringField(req.body.title, "Title", 1, 100);
        if (result.error) errors.title = result.error;
        else validated.title = result.value;
    }

    if (!isPartial || Object.prototype.hasOwnProperty.call(req.body, "shortLabel")) {
        const result = validateStringField(req.body.shortLabel, "Short label", 1, 20);
        if (result.error) errors.shortLabel = result.error;
        else validated.shortLabel = result.value;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "category")) {
        const result = validateOptionalCategoryField(req.body.category);
        if (result.error) errors.category = result.error;
        else validated.category = result.value;
    }

    if (!isPartial || Object.prototype.hasOwnProperty.call(req.body, "description")) {
        const result = validateStringField(req.body.description, "Description", 1, 300);
        if (result.error) errors.description = result.error;
        else validated.description = result.value;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "tags")) {
        const result = validateTagsField(req.body.tags);
        if (result.error) errors.tags = result.error;
        else validated.tags = result.value;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "artTheme")) {
        const rawTheme = req.body.artTheme;
        if (typeof rawTheme !== "string" || !ALLOWED_ART_THEMES.has(rawTheme.trim())) {
            errors.artTheme = "Art theme must be one of: art-one, art-two, art-three.";
        } else {
            validated.artTheme = rawTheme.trim();
        }
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "displayOrder")) {
        const rawOrder = req.body.displayOrder;
        if (!Number.isInteger(rawOrder) || rawOrder < 0 || rawOrder > 10000) {
            errors.displayOrder = "Display order must be an integer between 0 and 10000.";
        } else {
            validated.displayOrder = rawOrder;
        }
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "liveUrl")) {
        const result = validateUrlField(req.body.liveUrl, "Live URL");
        if (result.error) errors.liveUrl = result.error;
        else validated.liveUrl = result.value;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "repoUrl")) {
        const result = validateUrlField(req.body.repoUrl, "Repository URL");
        if (result.error) errors.repoUrl = result.error;
        else validated.repoUrl = result.value;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "imageUrl")) {
        const result = validateImageUrlField(req.body.imageUrl, "Image URL");
        if (result.error) errors.imageUrl = result.error;
        else validated.imageUrl = result.value;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "featured")) {
        if (typeof req.body.featured !== "boolean") {
            errors.featured = "Featured must be a boolean.";
        } else {
            validated.featured = req.body.featured;
        }
    }

    if (Object.keys(errors).length > 0) {
        return res.status(400).json({
            success: false,
            message: "Please fix the project validation errors.",
            errors
        });
    }

    req.validatedProject = validated;
    next();
}

function validateCreateProject(req, res, next) {
    return validateProjectBody(req, res, next, { isPartial: false });
}

function validateUpdateProject(req, res, next) {
    return validateProjectBody(req, res, next, { isPartial: true });
}

module.exports = {
    ALLOWED_ART_THEMES,
    ALLOWED_PROJECT_FIELDS,
    validateProjectListQuery,
    validateCreateProject,
    validateUpdateProject
};
