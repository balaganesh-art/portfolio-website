const express = require("express");
const { contactRateLimiter } = require("../middleware/rateLimiter");
const validateContact = require("../middleware/validateContact");
const { submitContactMessage } = require("../controllers/contactController");

const router = express.Router();

router.post("/", contactRateLimiter, validateContact, submitContactMessage);

module.exports = router;
