const express = require("express");
const router = express.Router();

const {
  createDocument,
} = require("../controllers/documentController");

// Create a new document
router.post("/", createDocument);

module.exports = router;    