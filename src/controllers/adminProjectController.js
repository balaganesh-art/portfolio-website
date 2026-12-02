const Project = require("../models/Project");

/**
 * Lists all projects sorted deterministically for the admin API.
 */
async function listAdminProjects(req, res) {
    const projects = await Project.find()
        .select("-__v")
        .sort({ displayOrder: 1, createdAt: 1, _id: 1 })
        .lean();

    res.status(200).json({
        success: true,
        count: projects.length,
        data: projects
    });
}

/**
 * Retrieves a single project by its validated ObjectId.
 */
async function getAdminProjectById(req, res) {
    const project = await Project.findById(req.params.id)
        .select("-__v")
        .lean();

    if (!project) {
        return res.status(404).json({
            success: false,
            message: "Project not found."
        });
    }

    res.status(200).json({
        success: true,
        data: project
    });
}

/**
 * Creates a new project from allowlisted, validated fields.
 */
async function createProject(req, res) {
    const createdProject = await Project.create(req.validatedProject);
    const projectObj = createdProject.toObject();
    delete projectObj.__v;

    res.status(201).json({
        success: true,
        message: "Project created successfully.",
        data: projectObj
    });
}

/**
 * Updates allowlisted project fields with Mongoose validators enabled.
 */
async function updateProject(req, res) {
    const updatedProject = await Project.findByIdAndUpdate(
        req.params.id,
        { $set: req.validatedProject },
        { returnDocument: "after", runValidators: true }
    )
        .select("-__v")
        .lean();

    if (!updatedProject) {
        return res.status(404).json({
            success: false,
            message: "Project not found."
        });
    }

    res.status(200).json({
        success: true,
        message: "Project updated successfully.",
        data: updatedProject
    });
}

/**
 * Deletes a project by its validated ObjectId.
 */
async function deleteProject(req, res) {
    const deletedProject = await Project.findByIdAndDelete(req.params.id)
        .select("_id")
        .lean();

    if (!deletedProject) {
        return res.status(404).json({
            success: false,
            message: "Project not found."
        });
    }

    res.status(200).json({
        success: true,
        message: "Project deleted successfully.",
        data: {
            id: String(deletedProject._id)
        }
    });
}

module.exports = {
    listAdminProjects,
    getAdminProjectById,
    createProject,
    updateProject,
    deleteProject
};
