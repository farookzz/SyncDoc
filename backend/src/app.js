const express = require("express");
const cors = require("cors");

const app = express();

// Allow requests from the SyncDoc frontend
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Middleware to read JSON data
app.use(express.json());

// Import routes
const documentRoutes = require("./routes/documentRoutes");
const authRoutes = require("./routes/authRoutes");

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "SyncDoc backend is running",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/documents", documentRoutes);

module.exports = app;
