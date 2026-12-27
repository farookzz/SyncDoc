
const express = require("express");
const router = express.Router();

const {
  createDocument,
  getDocuments,
  getDocument,
  updateDocument,
} = require("../controllers/documentController");

const authenticateToken = require("../middleware/authMiddleware");

// All document routes require authentication
router.use(authenticateToken);

// Create a new document
router.post("/", createDocument);

// Get all documents belonging to logged-in user
router.get("/", getDocuments);

// Get one document by ID
router.get("/:id", getDocument);

// Update an existing document
router.put("/:id", updateDocument);

module.exports = router;
