
const express = require("express");
const router = express.Router();

const {
  createDocument,
  getDocuments,
  getDocument,
  updateDocument,
  exportDocument,
} = require("../controllers/documentController");

const authenticateToken = require("../middleware/authMiddleware");

// Apply authentication to all document routes
router.use(authenticateToken);

// Document APIs
router.post("/", createDocument);
router.get("/", getDocuments);
router.get("/:id", getDocument);
router.put("/:id", updateDocument);

// Document export API
router.get("/:id/export", exportDocument);

module.exports = router;
