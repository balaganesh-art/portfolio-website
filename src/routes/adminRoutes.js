const express = require("express");
const requireAuth = require("../middleware/requireAuth");
const { verifyCsrfOnMutations } = require("../middleware/csrf");
const validateObjectId = require("../middleware/validateObjectId");
const {
    validateMessageListQuery,
    validateMessageStatusUpdate
} = require("../middleware/validateAdminMessage");
const {
    listMessages,
    getMessageById,
    updateMessageStatus,
    deleteMessage
} = require("../controllers/adminMessageController");
const {
    validateProjectListQuery,
    validateCreateProject,
    validateUpdateProject
} = require("../middleware/validateAdminProject");
const {
    listAdminProjects,
    getAdminProjectById,
    createProject,
    updateProject,
    deleteProject
} = require("../controllers/adminProjectController");

const router = express.Router();

// Require an authenticated, active admin and verify CSRF on all mutations
router.use(requireAuth);
router.use(verifyCsrfOnMutations);

/**
 * Verifies admin authentication and returns only the authenticated admin's email.
 */
router.get("/status", (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            email: req.admin.email
        }
    });
});

// Admin contact inbox endpoints
router.get("/messages", validateMessageListQuery, listMessages);
router.get("/messages/:id", validateObjectId, getMessageById);
router.patch("/messages/:id/status", validateObjectId, validateMessageStatusUpdate, updateMessageStatus);
router.delete("/messages/:id", validateObjectId, deleteMessage);

// Admin project management endpoints
router.get("/projects", validateProjectListQuery, listAdminProjects);
router.get("/projects/:id", validateObjectId, getAdminProjectById);
router.post("/projects", validateCreateProject, createProject);
router.patch("/projects/:id", validateObjectId, validateUpdateProject, updateProject);
router.delete("/projects/:id", validateObjectId, deleteProject);

module.exports = router;
