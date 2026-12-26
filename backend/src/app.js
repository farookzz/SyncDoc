const express = require("express");

const app = express();

// Middleware to read JSON data from incoming requests
app.use(express.json());

// Import document routes
const documentRoutes = require("./routes/documentRoutes");
const authRoutes = require("./routes/authRoutes");

// Basic health-check route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "SyncDoc backend is running",
  });
});

// Document API routes
app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);

module.exports = app;
