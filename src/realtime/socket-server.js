
const http = require("node:http");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const Y = require("yjs");

const Document = require("../../Database/models/Document");
const SharedDocumentManager = require("./shared-document-manager");

function createSocketServer({
    httpServer = null,
    documentManager = new SharedDocumentManager(),
    persistence = null,
    documentModel = Document,
    jwtSecret = process.env.JWT_SECRET
} = {}) {
    // Reuse the Express HTTP server when provided.
    // Otherwise, create a standalone HTTP server.
    const server = httpServer || http.createServer();

    const io = new Server(server, {
        cors: {
            origin: "*"
        }
    });

    // Store document restoration promises to avoid duplicate restoration.
    const restorePromises = new Map();

    // Serialize persistence operations for each document.
    const saveQueues = new Map();

    // Authenticate every Socket.IO connection using the existing JWT.
    io.use((socket, next) => {
        try {
            if (!jwtSecret) {
                return next(new Error("JWT_SECRET is not configured"));
            }

            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication token required"));
            }

            const decoded = jwt.verify(token, jwtSecret);

            if (
                !decoded.id ||
                !mongoose.Types.ObjectId.isValid(decoded.id)
            ) {
                return next(new Error("Invalid authentication token"));
            }

            socket.user = {
                id: decoded.id
            };

            next();
        } catch (error) {
            next(new Error("Invalid or expired authentication token"));
        }
    });

    async function verifyDocumentOwnership(documentId, userId) {
        if (!mongoose.Types.ObjectId.isValid(documentId)) {
            throw new Error("Invalid MongoDB document ID");
        }

        const document = await documentModel.findOne({
            _id: documentId,
            ownerId: userId
        });

        if (!document) {
            throw new Error("Document not found or access denied");
        }

        return document;
    }

    async function restoreDocument(documentId, doc) {
        if (!persistence) {
            return;
        }

        if (!restorePromises.has(documentId)) {
            const restorePromise = persistence
                .restoreDocumentState(documentId, doc)
                .catch((error) => {
                    restorePromises.delete(documentId);
                    throw error;
                });

            restorePromises.set(documentId, restorePromise);
        }

        await restorePromises.get(documentId);
    }

    function queueDocumentSave(documentId, doc) {
        if (!persistence) {
            return Promise.resolve();
        }

        const previousSave =
            saveQueues.get(documentId) || Promise.resolve();

        const currentSave = previousSave
            .catch(() => {
                // Allow future saves if an earlier save failed.
            })
            .then(() =>
                persistence.saveDocumentState(documentId, doc)
            );

        saveQueues.set(documentId, currentSave);

        currentSave.finally(() => {
            if (saveQueues.get(documentId) === currentSave) {
                saveQueues.delete(documentId);
            }
        }).catch(() => {});

        return currentSave;
    }

    io.on("connection", (socket) => {
        console.log(`Authenticated client connected: ${socket.id}`);

        // Join a document only after verifying ownership.
        socket.on("join-document", async (data, callback) => {
            try {
                const { documentId } = data || {};

                if (
                    typeof documentId !== "string" ||
                    !mongoose.Types.ObjectId.isValid(documentId)
                ) {
                    throw new Error("Invalid MongoDB document ID");
                }

                await verifyDocumentOwnership(
                    documentId,
                    socket.user.id
                );

                let doc = documentManager.getDocument(documentId);

                if (!doc) {
                    doc = documentManager.createDocument(documentId);
                }

                // Restore saved Yjs state before sending initial sync.
                await restoreDocument(documentId, doc);

                const room = `document:${documentId}`;

                await socket.join(room);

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

        // Accept updates only from authenticated room members.
        socket.on("document-update", async (data, callback) => {
            try {
                const { documentId, update } = data || {};

                if (
                    typeof documentId !== "string" ||
                    !mongoose.Types.ObjectId.isValid(documentId)
                ) {
                    throw new Error("Invalid MongoDB document ID");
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

                // Recheck ownership before accepting an update.
                await verifyDocumentOwnership(
                    documentId,
                    socket.user.id
                );

                const doc = documentManager.getDocument(documentId);

                if (!doc) {
                    throw new Error("Document not found");
                }

                const yjsUpdate = new Uint8Array(update);

                Y.applyUpdate(doc, yjsUpdate);

                // Save before acknowledging or broadcasting.
                await queueDocumentSave(documentId, doc);

                socket.to(room).emit("document-update", {
                    documentId,
                    update: yjsUpdate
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

    return {
        httpServer: server,
        io,
        documentManager
    };
}

// Start the standalone Socket.IO server.
if (require.main === module) {
    const path = require("node:path");

    require("dotenv").config({
        path: path.join(__dirname, "../../backend/.env")
    });

    const persistence = require("./yjs-persistence");
    const PORT = process.env.SOCKET_PORT || 3000;

    async function startSocketServer() {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from backend/.env");
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from backend/.env");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("Socket.IO MongoDB connection established");

        const { httpServer } = createSocketServer({
            persistence
        });

        httpServer.listen(PORT, () => {
            console.log(`Socket.IO server running on port ${PORT}`);
        });
    }

    startSocketServer().catch((error) => {
        console.error("Socket.IO startup failed:", error.message);
        process.exit(1);
    });
}

module.exports = { createSocketServer };
