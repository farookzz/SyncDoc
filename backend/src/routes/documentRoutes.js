const express = require("express");
const router = express.Router();

const {
  createDocument,
} = require("../controllers/documentController");

const authenticateToken = require("../middleware/authMiddleware");

// All document routes require authentication
router.use(authenticateToken);

// Create a new document
router.post("/", createDocument);

module.exports = router;
