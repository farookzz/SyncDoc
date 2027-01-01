
require("dotenv").config();

const http = require("node:http");
const app = require("./app");
const connectDB = require("./config/database");
const { createSocketServer } = require("../../src/realtime/socket-server");
const persistence = require("../../src/realtime/yjs-persistence");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    const connected = await connectDB();

    if (!connected) {
        throw new Error("MongoDB connection failed. Server startup aborted.");
    }

    // Create one HTTP server for Express and Socket.IO.
    const httpServer = http.createServer(app);

    // Attach Socket.IO to the existing HTTP server.
    createSocketServer({
        httpServer,
        persistence
    });

    httpServer.listen(PORT, () => {
        console.log(`SyncDoc API and Socket.IO running on port ${PORT}`);
    });
};

startServer().catch((error) => {
    console.error("SyncDoc startup failed:", error.message);
    process.exit(1);
});
