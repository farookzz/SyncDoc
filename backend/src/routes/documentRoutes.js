
const express = require("express");
const router = express.Router();

const {
  createDocument,
  getDocuments,
  getDocument,
  updateDocument,
} = require("../controllers/documentController");

const authenticateToken = require("../middleware/authMiddleware");

router.use(authenticateToken);

router.post("/", createDocument);
router.get("/", getDocuments);
router.get("/:id", getDocument);
router.put("/:id", updateDocument);

module.exports = router;
