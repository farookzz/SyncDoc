
const express = require("express");
const cors = require("cors");

const app = express();

// CORS configuration for local and Nandani's frontend
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "https://stowaway-grout-thinness.ngrok-free.dev",
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse incoming JSON requests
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

// Authentication routes
app.use("/api/auth", authRoutes);

// Document routes
app.use("/api/documents", documentRoutes);

module.exports = app;
