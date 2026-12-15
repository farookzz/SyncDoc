
const express = require("express");

const app = express();

// Middleware to read JSON data from incoming requests
app.use(express.json());

// Basic health-check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "SyncDoc backend is running",
  });
});

module.exports = app;
