
const http = require("node:http");
const { Server } = require("socket.io");
const Y = require("yjs");
const SharedDocumentManager = require("./shared-document-manager");

function createSocketServer({
    documentManager = new SharedDocumentManager()
} = {}) {
    const httpServer = http.createServer();

    const io = new Server(httpServer, {
        cors: {
            origin: "*"
        }
    });

    io.on("connection", (socket) => {
        console.log(`Client connected: ${socket.id}`);

        // Join a document-specific room
        socket.on("join-document", async (data, callback) => {
            try {
                const { documentId } = data || {};

                if (
                    typeof documentId !== "string" ||
                    !documentId.trim()
                ) {
                    throw new Error("A valid document ID is required");
                }

                let doc = documentManager.getDocument(documentId);

                if (!doc) {
                    doc = documentManager.createDocument(documentId);
                }

                const room = `document:${documentId}`;

                await socket.join(room);

                // Send the current server document state
                const update = Y.encodeStateAsUpdate(doc);

                socket.emit("document-sync", {
                    documentId,
                    update
                });

                if (typeof callback === "function") {
                    callback({ success: true });
                }
            } catch (error) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: error.message
                    });
                }
            }
        });

        // Receive and broadcast Yjs document updates
        socket.on("document-update", (data, callback) => {
            try {
                const { documentId, update } = data || {};

                if (
                    typeof documentId !== "string" ||
                    !documentId.trim()
                ) {
                    throw new Error("A valid document ID is required");
                }

                const room = `document:${documentId}`;

                if (!socket.rooms.has(room)) {
                    throw new Error("Join the document room first");
                }

                if (
                    !(update instanceof Uint8Array) &&
                    !Array.isArray(update)
                ) {
                    throw new Error("A valid Yjs update is required");
                }

                const doc = documentManager.getDocument(documentId);

                if (!doc) {
                    throw new Error("Document not found");
                }

                Y.applyUpdate(doc, new Uint8Array(update));

                // Broadcast to other clients in the same room
                socket.to(room).emit("document-update", {
                    documentId,
                    update
                });

                if (typeof callback === "function") {
                    callback({ success: true });
                }
            } catch (error) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: error.message
                    });
                }
            }
        });

        socket.on("disconnect", () => {
            console.log(`Client disconnected: ${socket.id}`);
        });
    });

    return { httpServer, io, documentManager };
}

if (require.main === module) {
    const { httpServer } = createSocketServer();
    const PORT = process.env.PORT || 3000;

    httpServer.listen(PORT, () => {
        console.log(`Socket.io server running on port ${PORT}`);
    });
}

module.exports = { createSocketServer };
