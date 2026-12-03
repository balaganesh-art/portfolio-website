const mongoose = require("mongoose");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_CONTACT_SCOPES = [
    "Custom Website",
    "Full-Stack Web App",
    "Website Redesign / UI Upgrade",
    "Other"
];
const ALLOWED_CONTACT_BUDGETS = [
    "< $500 / ₹25k",
    "$500 – $1,500 / ₹25k – ₹75k",
    "$1,500 – $3,000 / ₹75k – ₹1.5L",
    "$3,000+ / ₹1.5L+"
];

const noNewlineValidator = {
    validator: value => typeof value !== "string" || !/[\r\n]/.test(value),
    message: "Field cannot contain line breaks"
};

const messageSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: [2, "Name must be at least 2 characters"],
            maxlength: [80, "Name cannot exceed 80 characters"],
            validate: noNewlineValidator
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            trim: true,
            lowercase: true,
            maxlength: [254, "Email cannot exceed 254 characters"],
            match: [EMAIL_REGEX, "Please enter a valid email address"]
        },
        subject: {
            type: String,
            trim: true,
            maxlength: [120, "Subject cannot exceed 120 characters"],
            validate: noNewlineValidator,
            default: ""
        },
        scope: {
            type: String,
            trim: true,
            enum: {
                values: ["", ...ALLOWED_CONTACT_SCOPES],
                message: "Please select a valid project scope option"
            },
            default: ""
        },
        budget: {
            type: String,
            trim: true,
            enum: {
                values: ["", ...ALLOWED_CONTACT_BUDGETS],
                message: "Please select a valid estimated budget option"
            },
            default: ""
        },
        message: {
            type: String,
            required: [true, "Message is required"],
            trim: true,
            minlength: [10, "Message must be at least 10 characters"],
            maxlength: [2000, "Message cannot exceed 2000 characters"]
        },
        status: {
            type: String,
            enum: ["new", "read", "replied"],
            default: "new"
        }
    },
    {
        timestamps: true
    }
);

messageSchema.index({ createdAt: -1, _id: -1 });
messageSchema.index({ status: 1, createdAt: -1, _id: -1 });

const Message = mongoose.model("Message", messageSchema);
Message.ALLOWED_CONTACT_SCOPES = ALLOWED_CONTACT_SCOPES;
Message.ALLOWED_CONTACT_BUDGETS = ALLOWED_CONTACT_BUDGETS;

module.exports = Message;
