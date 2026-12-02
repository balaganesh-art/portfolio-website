const Project = require("../models/Project");

/**
 * Fetch all portfolio projects sorted by displayOrder, then creation date.
 */
async function getProjects(req, res) {
    const projects = await Project.find()
        .select("-__v -createdAt -updatedAt")
        .sort({ displayOrder: 1, createdAt: 1, _id: 1 })
        .lean();

    res.status(200).json({
        success: true,
        count: projects.length,
        data: projects
    });
}

module.exports = {
    getProjects
};
