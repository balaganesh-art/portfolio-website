const Message = require("../models/Message");

/**
 * Lists contact messages with pagination, newest first, and optional status filter.
 */
async function listMessages(req, res) {
    const { page, limit, status } = req.messageListQuery;
    const filter = status ? { status } : {};
    const skip = (page - 1) * limit;

    const [messages, totalItems] = await Promise.all([
        Message.find(filter)
            .select("-__v")
            .sort({ createdAt: -1, _id: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Message.countDocuments(filter)
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

    res.status(200).json({
        success: true,
        data: messages,
        pagination: {
            page,
            limit,
            totalItems,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1 && page - 1 <= totalPages
        }
    });
}

/**
 * Retrieves a single contact message by its validated ObjectId.
 */
async function getMessageById(req, res) {
    const message = await Message.findById(req.params.id)
        .select("-__v")
        .lean();

    if (!message) {
        return res.status(404).json({
            success: false,
            message: "Message not found."
        });
    }

    res.status(200).json({
        success: true,
        data: message
    });
}

/**
 * Updates only the status field of a contact message.
 */
async function updateMessageStatus(req, res) {
    const updatedMessage = await Message.findByIdAndUpdate(
        req.params.id,
        { $set: { status: req.validatedStatus } },
        { returnDocument: "after", runValidators: true }
    )
        .select("-__v")
        .lean();

    if (!updatedMessage) {
        return res.status(404).json({
            success: false,
            message: "Message not found."
        });
    }

    res.status(200).json({
        success: true,
        message: "Message status updated.",
        data: updatedMessage
    });
}

/**
 * Deletes a contact message by its validated ObjectId.
 */
async function deleteMessage(req, res) {
    const deletedMessage = await Message.findByIdAndDelete(req.params.id)
        .select("_id")
        .lean();

    if (!deletedMessage) {
        return res.status(404).json({
            success: false,
            message: "Message not found."
        });
    }

    res.status(200).json({
        success: true,
        message: "Message deleted successfully.",
        data: {
            id: String(deletedMessage._id)
        }
    });
}

module.exports = {
    listMessages,
    getMessageById,
    updateMessageStatus,
    deleteMessage
};
