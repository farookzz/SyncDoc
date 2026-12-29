const mongoose = require("mongoose");
const path = require("path");
const dotenv = require("dotenv");

// Load backend/.env explicitly
dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in backend/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully");
    return true;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
};

module.exports = connectDB;