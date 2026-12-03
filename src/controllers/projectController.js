const Project = require("../models/Project");

/**
 * Fetch all portfolio projects sorted by displayOrder, then creation date.
 */
async function getProjects(req, res) {
    const rawProjects = await Project.find()
        .select("-__v -createdAt -updatedAt")
        .sort({ displayOrder: 1, createdAt: 1, _id: 1 })
        .lean();

    const projects = rawProjects.map((project) => ({
        ...project,
        category: typeof project.category === "string" ? project.category : "",
        imageUrl: typeof project.imageUrl === "string" ? project.imageUrl : ""
    }));

    res.status(200).json({
        success: true,
        count: projects.length,
        data: projects
    });
}

module.exports = {
    getProjects
};
