const http = require("node:http");
const { Server } = require("socket.io");

function createSocketServer() {
    const httpServer = http.createServer();

    const io = new Server(httpServer, {
        cors: {
            origin: "*"
        }
    });

    io.on("connection", (socket) => {
        console.log(`Client connected: ${socket.id}`);

        socket.on("disconnect", () => {
            console.log(`Client disconnected: ${socket.id}`);
        });
    });

    return { httpServer, io };
}

if (require.main === module) {
    const { httpServer } = createSocketServer();
    const PORT = process.env.PORT || 3000;

    httpServer.listen(PORT, () => {
        console.log(`Socket.io server running on port ${PORT}`);
    });
}

module.exports = { createSocketServer };
