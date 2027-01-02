const http = require("node:http");
const { Server } = require("socket.io");
const Y = require("yjs");
const decoding = require("lib0/decoding");
const {
    Awareness,
    applyAwarenessUpdate,
    encodeAwarenessUpdate,
    removeAwarenessStates
} = require("y-protocols/awareness");

const SharedDocumentManager = require("./shared-document-manager");

function createSocketServer({
    documentManager = new SharedDocumentManager()
} = {}) {
    const httpServer = http.createServer();

    const io = new Server(httpServer, {
        cors: { origin: "*" }
    });

    const documentUsers = new Map();
    const documentEditors = new Map();
    const documentAwareness = new Map();
    const socketAwarenessClients = new Map();

    function getAwareness(documentId, doc) {
        if (!documentAwareness.has(documentId)) {
            const awareness = new Awareness(doc);

            awareness.on("update", ({ added, updated, removed }, origin) => {
                const changedClients = [...added, ...updated, ...removed];

                if (changedClients.length === 0) return;

                const update = encodeAwarenessUpdate(
                    awareness,
                    changedClients
                );

                // Broadcast server-side changes, including disconnect cleanup.
                if (origin === "server-cleanup") {
                    io.to(`document:${documentId}`).emit("awareness-update", {
                        documentId,
                        update
                    });
                } else if (origin && origin.broadcastToRoom) {
                    io.to(`document:${documentId}`).emit("awareness-update", {
                        documentId,
                        update
                    });
                }
            });

            documentAwareness.set(documentId, awareness);
        }

        return documentAwareness.get(documentId);
    }

    io.on("connection", (socket) => {
        console.log(`Client connected: ${socket.id}`);

        socketAwarenessClients.set(socket.id, new Map());

        socket.on("join-document", async (data, callback) => {
            try {
                const { documentId, user = {} } = data || {};

                if (typeof documentId !== "string" || !documentId.trim()) {
                    throw new Error("A valid document ID is required");
                }

                let doc = documentManager.getDocument(documentId);
                if (!doc) doc = documentManager.createDocument(documentId);

                const room = `document:${documentId}`;
                await socket.join(room);

                let users = documentUsers.get(documentId);
                if (!users) {
                    users = new Map();
                    documentUsers.set(documentId, users);
                }

                const isNewUser = !users.has(socket.id);

                const presence = {
                    socketId: socket.id,
                    userId: typeof user.id === "string" && user.id.trim()
                        ? user.id.trim() : socket.id,
                    name: typeof user.name === "string" && user.name.trim()
                        ? user.name.trim() : "Anonymous"
                };

                users.set(socket.id, presence);

                socket.emit("document-sync", {
                    documentId,
                    update: Y.encodeStateAsUpdate(doc)
                });

                socket.emit("active-users", {
                    documentId,
                    users: Array.from(users.values())
                });

                const awareness = getAwareness(documentId, doc);
                const activeAwarenessClients = Array.from(
                    awareness.getStates().keys()
                ).filter((clientId) => awareness.getStates().get(clientId) !== null);

                if (activeAwarenessClients.length > 0) {
                    socket.emit("awareness-state", {
                        documentId,
                        update: encodeAwarenessUpdate(
                            awareness,
                            activeAwarenessClients
                        )
                    });
                }

                if (isNewUser) {
                    socket.to(room).emit("user-joined", {
                        documentId,
                        user: presence
                    });
                }

                if (typeof callback === "function") {
                    callback({ success: true });
                }
            } catch (error) {
                if (typeof callback === "function") {
                    callback({ success: false, message: error.message });
                }
            }
        });

        // Receive Yjs Awareness updates from a joined client.
        socket.on("awareness-update", (data, callback) => {
            try {
                const { documentId, update } = data || {};

                if (typeof documentId !== "string" || !documentId.trim()) {
                    throw new Error("A valid document ID is required");
                }

                const room = `document:${documentId}`;

                if (!socket.rooms.has(room)) {
                    throw new Error("Join the document room first");
                }

                if (!(update instanceof Uint8Array) && !Array.isArray(update)) {
                    throw new Error("A valid Awareness update is required");
                }

                const doc = documentManager.getDocument(documentId);
                if (!doc) throw new Error("Document not found");

                const awareness = getAwareness(documentId, doc);

                const origin = {
                    socketId: socket.id,
                    broadcastToRoom: true
                };

           const updateBytes = new Uint8Array(update);

// Read only the Awareness client IDs contained in this update.
const decoder = decoding.createDecoder(updateBytes);
const clientCount = decoding.readVarUint(decoder);
const updatedClientIds = [];

for (let i = 0; i < clientCount; i++) {
    const clientId = decoding.readVarUint(decoder);

    // Skip the clock and encoded state.
    decoding.readVarUint(decoder);
    decoding.readVarString(decoder);

    updatedClientIds.push(clientId);
}

const clients = socketAwarenessClients.get(socket.id);

if (!clients) {
    throw new Error("Socket Awareness tracking not found");
}

let documentClients = clients.get(documentId);

if (!documentClients) {
    documentClients = new Set();
    clients.set(documentId, documentClients);
}

for (const clientId of updatedClientIds) {
    documentClients.add(clientId);
}

applyAwarenessUpdate(awareness, updateBytes, origin);


                if (typeof callback === "function") {
                    callback({ success: true });
                }
            } catch (error) {
                if (typeof callback === "function") {
                    callback({ success: false, message: error.message });
                }
            }
        });


      socket.on("start-editing", (data, callback) => {
    try {
        const { documentId, blockId } = data || {};

        if (typeof documentId !== "string" || !documentId.trim()) {
            throw new Error("A valid document ID is required");
        }

        if (blockId !== undefined &&
            (typeof blockId !== "string" || !blockId.trim())) {
            throw new Error("A valid block ID is required");
        }

        const room = `document:${documentId}`;

        if (!socket.rooms.has(room)) {
            throw new Error("Join the document room first");
        }

        const presence = documentUsers.get(documentId)?.get(socket.id);
        if (!presence) throw new Error("User presence not found");

        let editors = documentEditors.get(documentId);

        if (!editors) {
            editors = new Map();
            documentEditors.set(documentId, editors);
        }

        let userBlocks = editors.get(socket.id);

        if (!userBlocks) {
            userBlocks = new Map();
            editors.set(socket.id, userBlocks);
        }

        const editingBlockId = blockId || "__document__";
        userBlocks.set(editingBlockId, presence);

        if (blockId) {
            socket.to(room).emit("block-editing-started", {
                documentId,
                blockId,
                user: presence
            });
        } else {
            socket.to(room).emit("editing-started", {
                documentId,
                user: presence
            });
        }

        if (typeof callback === "function") {
            callback({ success: true });
        }
    } catch (error) {
        if (typeof callback === "function") {
            callback({ success: false, message: error.message });
        }
    }
});

       socket.on("stop-editing", (data, callback) => {
    try {
        const { documentId, blockId } = data || {};

        if (typeof documentId !== "string" || !documentId.trim()) {
            throw new Error("A valid document ID is required");
        }

        if (blockId !== undefined &&
            (typeof blockId !== "string" || !blockId.trim())) {
            throw new Error("A valid block ID is required");
        }

        const room = `document:${documentId}`;

        if (!socket.rooms.has(room)) {
            throw new Error("Join the document room first");
        }

        const editors = documentEditors.get(documentId);
        const userBlocks = editors?.get(socket.id);
        const editingBlockId = blockId || "__document__";
        const presence = userBlocks?.get(editingBlockId);

        if (presence) {
            userBlocks.delete(editingBlockId);

            if (blockId) {
                socket.to(room).emit("block-editing-stopped", {
                    documentId,
                    blockId,
                    user: presence
                });
            } else {
                socket.to(room).emit("editing-stopped", {
                    documentId,
                    user: presence
                });
            }

            if (userBlocks.size === 0) {
                editors.delete(socket.id);
            }

            if (editors.size === 0) {
                documentEditors.delete(documentId);
            }
        }

        if (typeof callback === "function") {
            callback({ success: true });
        }
    } catch (error) {
        if (typeof callback === "function") {
            callback({ success: false, message: error.message });
        }
    }
});

        socket.on("document-update", (data, callback) => {
            try {
                const { documentId, update } = data || {};

                if (typeof documentId !== "string" || !documentId.trim()) {
                    throw new Error("A valid document ID is required");
                }

                const room = `document:${documentId}`;

                if (!socket.rooms.has(room)) {
                    throw new Error("Join the document room first");
                }

                if (!(update instanceof Uint8Array) && !Array.isArray(update)) {
                    throw new Error("A valid Yjs update is required");
                }

                const doc = documentManager.getDocument(documentId);
                if (!doc) throw new Error("Document not found");

                Y.applyUpdate(doc, new Uint8Array(update));

                socket.to(room).emit("document-update", {
                    documentId,
                    update
                });

                if (typeof callback === "function") {
                    callback({ success: true });
                }
            } catch (error) {
                if (typeof callback === "function") {
                    callback({ success: false, message: error.message });
                }
            }
        });

        socket.on("disconnect", () => {
            console.log(`Client disconnected: ${socket.id}`);

            const clientDocuments = socketAwarenessClients.get(socket.id);

            if (clientDocuments) {
                for (const [documentId, clientIds] of clientDocuments.entries()) {
                    const awareness = documentAwareness.get(documentId);

                    if (awareness && clientIds.size > 0) {
                        removeAwarenessStates(
                            awareness,
                            Array.from(clientIds),
                            "server-cleanup"
                        );
                    }
                }
            }

            socketAwarenessClients.delete(socket.id);

            for (const [documentId, users] of documentUsers.entries()) {
                const presence = users.get(socket.id);
                if (!presence) continue;

                const room = `document:${documentId}`;
               const editors = documentEditors.get(documentId);
const userBlocks = editors?.get(socket.id);

if (userBlocks) {
    for (const [blockId, presence] of userBlocks.entries()) {
        if (blockId === "__document__") {
            socket.to(room).emit("editing-stopped", {
                documentId,
                user: presence
            });
        } else {
            socket.to(room).emit("block-editing-stopped", {
                documentId,
                blockId,
                user: presence
            });
        }
    }

    editors.delete(socket.id);

    if (editors.size === 0) {
        documentEditors.delete(documentId);
    }
}

                users.delete(socket.id);

                socket.to(room).emit("user-left", {
                    documentId,
                    user: presence
                });

                if (users.size === 0) {
                    documentUsers.delete(documentId);
                }
            }
        });
    });
httpServer.on("close", () => {
    for (const awareness of documentAwareness.values()) {
        awareness.destroy();
    }

    documentAwareness.clear();
});
    return { httpServer, io, documentManager, documentAwareness };
}

if (require.main === module) {
    const { httpServer } = createSocketServer();
    const PORT = process.env.PORT || 3000;

    httpServer.listen(PORT, () => {
        console.log(`Socket.io server running on port ${PORT}`);
    });
}

module.exports = { createSocketServer };