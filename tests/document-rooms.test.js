
const test = require("node:test");
const assert = require("node:assert/strict");
const Y = require("yjs");
const { io: createClient } = require("socket.io-client");
const { createSocketServer } = require("../src/realtime/socket-server");

test("should broadcast updates only to clients in the same document room", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });
    const client3 = createClient(url, { reconnection: false });

    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();
    const doc3 = new Y.Doc();

    const documentA = "document-room-A";
    const documentB = "document-room-B";

    try {
        await Promise.all([
            new Promise((resolve, reject) => {
                client1.once("connect", resolve);
                client1.once("connect_error", reject);
            }),
            new Promise((resolve, reject) => {
                client2.once("connect", resolve);
                client2.once("connect_error", reject);
            }),
            new Promise((resolve, reject) => {
                client3.once("connect", resolve);
                client3.once("connect_error", reject);
            })
        ]);

        const joinDocument = (client, documentId) =>
            new Promise((resolve, reject) => {
                client.emit("join-document", { documentId }, (result) => {
                    if (result.success) resolve();
                    else reject(new Error(result.message));
                });
            });

        const receivedUpdate = (client, doc) => {
            client.on("document-update", ({ update }) => {
                Y.applyUpdate(doc, new Uint8Array(update), client);
            });
        };

        receivedUpdate(client2, doc2);
        receivedUpdate(client3, doc3);

        await joinDocument(client1, documentA);
        await joinDocument(client2, documentA);
        await joinDocument(client3, documentB);

        // Client 1 sends an update to document A.
        const updateReceived = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Client 2 did not receive the update"));
            }, 2000);

            doc2.on("update", () => {
                if (doc2.getText("content").toString() === "Room A update") {
                    clearTimeout(timeout);
                    resolve();
                }
            });
        });

        doc1.getText("content").insert(0, "Room A update");

        const update = Y.encodeStateAsUpdate(doc1);

        await new Promise((resolve, reject) => {
            client1.emit(
                "document-update",
                {
                    documentId: documentA,
                    update: Array.from(update)
                },
                (result) => {
                    if (result.success) resolve();
                    else reject(new Error(result.message));
                }
            );
        });

        await updateReceived;

        assert.equal(
            doc2.getText("content").toString(),
            "Room A update"
        );

        assert.equal(
            doc3.getText("content").toString(),
            ""
        );
    } finally {
        client1.close();
        client2.close();
        client3.close();

        doc1.destroy();
        doc2.destroy();
        doc3.destroy();

        await new Promise((resolve) => io.close(resolve));
    }
});

test("should reject updates from clients that have not joined the document room", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const client = createClient(
        `http://localhost:${httpServer.address().port}`,
        { reconnection: false }
    );

    const doc = new Y.Doc();

    try {
        await new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

        const update = Y.encodeStateAsUpdate(doc);

        const result = await new Promise((resolve) => {
            client.emit(
                "document-update",
                {
                    documentId: "private-document",
                    update: Array.from(update)
                },
                resolve
            );
        });

        assert.equal(result.success, false);
        assert.equal(result.message, "Join the document room first");
    } finally {
        client.close();
        doc.destroy();
        await new Promise((resolve) => io.close(resolve));
    }
});

test("should reject invalid document IDs when joining a room", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const client = createClient(
        `http://localhost:${httpServer.address().port}`,
        { reconnection: false }
    );

    try {
        await new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

        const result = await new Promise((resolve) => {
            client.emit("join-document", { documentId: "" }, resolve);
        });

        assert.equal(result.success, false);
        assert.equal(result.message, "A valid document ID is required");
    } finally {
        client.close();
        await new Promise((resolve) => io.close(resolve));
    }
});
