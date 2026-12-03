const Message = require("../models/Message");

/**
 * Save a validated contact form submission to MongoDB.
 */
async function submitContactMessage(req, res) {
    const { name, email, subject, scope, budget, message } = req.validatedContact;

    const savedMessage = await Message.create({
        name,
        email,
        subject,
        scope,
        budget,
        message
    });

    res.status(201).json({
        success: true,
        message: "Thank you! Your message has been received.",
        data: {
            id: savedMessage._id,
            createdAt: savedMessage.createdAt
        }
    });
}

module.exports = {
    submitContactMessage
};
