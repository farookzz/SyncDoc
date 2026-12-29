const { io } = require("socket.io-client");
const Y = require("yjs");
const { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate } =
    require("y-protocols/awareness");

const socket = io("http://localhost:3000", {
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000
});

const documentId = "syncdoc-demo";

const user = {
    id: "user-1",
    name: "SyncDoc User"
};

const doc = new Y.Doc();
const awareness = new Awareness(doc);

awareness.setLocalStateField("user", user);

let joined = false;

// Join on initial connection and every reconnection.
socket.on("connect", () => {
    console.log(`Connected! Socket ID: ${socket.id}`);

    joined = false;

    socket.emit("join-document", {
        documentId,
        user
    }, (response) => {
        if (response.success) {
            joined = true;
            console.log(`Successfully joined document: ${documentId}`);

            // Publish our local Awareness state after joining.
            const localUpdate = encodeAwarenessUpdate(
                awareness,
                [doc.clientID]
            );

            socket.emit("awareness-update", {
                documentId,
                update: Array.from(localUpdate)
            }, (result) => {
                if (!result?.success) {
                    console.error("Awareness publish failed:", result?.message);
                }
            });
        } else {
            console.error("Failed to join document:", response.message);
        }
    });
});

// Send local Awareness changes to the server.
awareness.on("update", ({ added, updated, removed }, origin) => {
    if (origin === "server" || !socket.connected || !joined) return;

    const changedClients = [...added, ...updated, ...removed];

    if (changedClients.length === 0) return;

    const update = encodeAwarenessUpdate(awareness, changedClients);

    socket.emit("awareness-update", {
        documentId,
        update: Array.from(update)
    });
});

// Receive the latest document state after joining.
socket.on("document-sync", (data) => {
    console.log("Document synchronized:", data.documentId);
    console.log("Latest Yjs state received successfully.");
});

// Receive other users' document updates.
socket.on("document-update", (data) => {
    console.log("Document update received:", data.documentId);
});

// Receive initial Awareness states.
socket.on("awareness-state", (data) => {
    if (data.documentId !== documentId) return;

    applyAwarenessUpdate(
        awareness,
        new Uint8Array(data.update),
        "server"
    );

    console.log("Current Awareness states:", Array.from(awareness.getStates().values()));
});

// Receive live Awareness changes.
socket.on("awareness-update", (data) => {
    if (data.documentId !== documentId) return;

    applyAwarenessUpdate(
        awareness,
        new Uint8Array(data.update),
        "server"
    );

    console.log("Presence updated:", Array.from(awareness.getStates().values()));
});

// Connection lost.
socket.on("disconnect", (reason) => {
    joined = false;
    console.log(`Disconnected: ${reason}`);
});

// Reconnection attempts.
socket.io.on("reconnect_attempt", (attempt) => {
    console.log(`Reconnection attempt: ${attempt}`);
});

socket.io.on("reconnect", (attempt) => {
    console.log(`Reconnected successfully after ${attempt} attempt(s).`);
});

socket.io.on("reconnect_error", (error) => {
    console.error("Reconnection error:", error.message);
});

socket.io.on("reconnect_failed", () => {
    console.error("Unable to reconnect after maximum attempts.");
});

socket.on("connect_error", (error) => {
    console.error("Connection error:", error.message);
});

// Clean up local resources when this process exits.
process.on("SIGINT", () => {
    awareness.destroy();
    doc.destroy();
    socket.close();
    process.exit(0);
});