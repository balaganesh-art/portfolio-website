const mongoose = require("mongoose");

const SAFE_IMAGE_ASSET_REGEX = /^\/images\/(?!.*\.\.)[a-zA-Z0-9][a-zA-Z0-9._/-]*\.(?:png|jpe?g|webp)$/i;

function isOptionalHttpUrl(value) {
    if (!value) {
        return true;
    }
    try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

function isSafeImagePathOrHttpUrl(value) {
    if (!value) {
        return true;
    }
    if (SAFE_IMAGE_ASSET_REGEX.test(value)) {
        return true;
    }
    return isOptionalHttpUrl(value);
}

const projectSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Project title is required"],
            trim: true,
            maxlength: [100, "Title cannot exceed 100 characters"]
        },
        shortLabel: {
            type: String,
            required: [true, "Short label is required"],
            trim: true,
            maxlength: [20, "Short label cannot exceed 20 characters"]
        },
        category: {
            type: String,
            trim: true,
            maxlength: [80, "Category cannot exceed 80 characters"],
            validate: {
                validator: value => typeof value !== "string" || !/[\r\n]/.test(value),
                message: "Category cannot contain line breaks"
            },
            default: ""
        },
        description: {
            type: String,
            required: [true, "Project description is required"],
            trim: true,
            maxlength: [300, "Description cannot exceed 300 characters"]
        },
        tags: {
            type: [
                {
                    type: String,
                    trim: true,
                    maxlength: [30, "Each tag cannot exceed 30 characters"]
                }
            ],
            validate: {
                validator: arr => !Array.isArray(arr) || arr.length <= 15,
                message: "A project cannot have more than 15 tags"
            },
            default: []
        },
        artTheme: {
            type: String,
            enum: ["art-one", "art-two", "art-three"],
            default: "art-one"
        },
        displayOrder: {
            type: Number,
            min: [0, "Display order must be at least 0"],
            max: [10000, "Display order cannot exceed 10000"],
            validate: {
                validator: Number.isInteger,
                message: "Display order must be an integer"
            },
            default: 0
        },
        liveUrl: {
            type: String,
            trim: true,
            maxlength: [500, "Live URL cannot exceed 500 characters"],
            validate: {
                validator: isOptionalHttpUrl,
                message: "Live URL must start with http:// or https://"
            },
            default: ""
        },
        repoUrl: {
            type: String,
            trim: true,
            maxlength: [500, "Repository URL cannot exceed 500 characters"],
            validate: {
                validator: isOptionalHttpUrl,
                message: "Repository URL must start with http:// or https://"
            },
            default: ""
        },
        imageUrl: {
            type: String,
            trim: true,
            maxlength: [500, "Image URL cannot exceed 500 characters"],
            validate: {
                validator: isSafeImagePathOrHttpUrl,
                message: "Image URL must start with http://, https://, or /images/"
            },
            default: ""
        },
        featured: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

projectSchema.index({ displayOrder: 1, createdAt: 1, _id: 1 });

const Project = mongoose.model("Project", projectSchema);
Project.isOptionalHttpUrl = isOptionalHttpUrl;
Project.isSafeImagePathOrHttpUrl = isSafeImagePathOrHttpUrl;

module.exports = Project;
