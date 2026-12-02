const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_NEWLINE = /[\r\n]/;

/**
 * Validates and trims incoming contact form fields before hitting the database.
 */
function validateContact(req, res, next) {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const errors = {};

    const rawName = typeof body.name === "string" ? body.name.trim() : "";
    const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const rawSubject = typeof body.subject === "string" ? body.subject.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!rawName) {
        errors.name = "Name is required.";
    } else if (HAS_NEWLINE.test(rawName)) {
        errors.name = "Name cannot contain line breaks.";
    } else if (rawName.length < 2 || rawName.length > 80) {
        errors.name = "Name must be between 2 and 80 characters.";
    }

    if (!rawEmail) {
        errors.email = "Email is required.";
    } else if (HAS_NEWLINE.test(rawEmail)) {
        errors.email = "Email cannot contain line breaks.";
    } else if (rawEmail.length > 254) {
        errors.email = "Email cannot exceed 254 characters.";
    } else if (!EMAIL_REGEX.test(rawEmail)) {
        errors.email = "Please provide a valid email address.";
    }

    if (HAS_NEWLINE.test(rawSubject)) {
        errors.subject = "Subject cannot contain line breaks.";
    } else if (rawSubject.length > 120) {
        errors.subject = "Subject cannot exceed 120 characters.";
    }

    if (!message) {
        errors.message = "Message is required.";
    } else if (message.length < 10 || message.length > 2000) {
        errors.message = "Message must be between 10 and 2000 characters.";
    }

    if (Object.keys(errors).length > 0) {
        return res.status(400).json({
            success: false,
            message: "Please fix the form errors.",
            errors
        });
    }

    req.validatedContact = {
        name: rawName,
        email: rawEmail,
        subject: rawSubject,
        message
    };
    next();
}

module.exports = validateContact;
