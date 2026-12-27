const express = require("express");
const router = express.Router();

const {
  createDocument,
  getDocument,
  getDocuments,
} = require("../controllers/documentController");

const authenticateToken = require("../middleware/authMiddleware");

// Protect all document endpoints with JWT authentication
router.use(authenticateToken);

// Create a new document
router.post("/", createDocument);

// Get all documents belonging to the logged-in user
router.get("/", getDocuments);

// Get one document by ID
router.get("/:id", getDocument);

module.exports = router;
