
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const Y = require("yjs");
const { io: createClient } = require("socket.io-client");
const { createSocketServer } = require("../src/realtime/socket-server");

const JWT_SECRET = "test-secret";
const USER_ID = "507f1f77bcf86cd799439011";

const DOCUMENT_A = "507f1f77bcf86cd799439012";
const DOCUMENT_B = "507f1f77bcf86cd799439013";

function createTestServer() {
    const documentModel = {
        findOne: async ({ _id, ownerId }) => {
            if (
                ownerId === USER_ID &&
                [_id.toString(), DOCUMENT_A, DOCUMENT_B].includes(_id.toString())
            ) {
                return { _id, ownerId };
            }
            return null;
        }
    };

    const { httpServer, io } = createSocketServer({
        jwtSecret: JWT_SECRET,
        documentModel
    });

    return { httpServer, io };
}

function createAuthenticatedClient(url) {
    const token = jwt.sign({ id: USER_ID }, JWT_SECRET);

    return createClient(url, {
        reconnection: false,
        auth: { token }
    });
}

function waitForConnection(client) {
    return new Promise((resolve, reject) => {
        client.once("connect", resolve);
        client.once("connect_error", reject);
    });
}

function joinDocument(client, documentId) {
    return new Promise((resolve, reject) => {
        client.emit("join-document", { documentId }, (result) => {
            if (result.success) resolve(result);
            else reject(new Error(result.message));
        });
    });
}

test("should broadcast updates only to clients in the same document room", async () => {
    const { httpServer, io } = createTestServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const client1 = createAuthenticatedClient(url);
    const client2 = createAuthenticatedClient(url);
    const client3 = createAuthenticatedClient(url);

    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();
    const doc3 = new Y.Doc();

    try {
        await Promise.all([
            waitForConnection(client1),
            waitForConnection(client2),
            waitForConnection(client3)
        ]);

        const receivedUpdate = new Promise((resolve, reject) => {
            const timeout = setTimeout(
                () => reject(new Error("Client 2 did not receive the update")),
                2000
            );

            doc2.on("update", () => {
                if (doc2.getText("content").toString() === "Room A update") {
                    clearTimeout(timeout);
                    resolve();
                }
            });
        });

        client2.on("document-update", ({ update }) => {
            Y.applyUpdate(doc2, new Uint8Array(update));
        });

        client3.on("document-update", ({ update }) => {
            Y.applyUpdate(doc3, new Uint8Array(update));
        });

        await joinDocument(client1, DOCUMENT_A);
        await joinDocument(client2, DOCUMENT_A);
        await joinDocument(client3, DOCUMENT_B);

        doc1.getText("content").insert(0, "Room A update");

        const update = Y.encodeStateAsUpdate(doc1);

        await new Promise((resolve, reject) => {
            client1.emit(
                "document-update",
                {
                    documentId: DOCUMENT_A,
                    update: Array.from(update)
                },
                (result) => {
                    if (result.success) resolve();
                    else reject(new Error(result.message));
                }
            );
        });

        await receivedUpdate;

        assert.equal(doc2.getText("content").toString(), "Room A update");
        assert.equal(doc3.getText("content").toString(), "");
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
    const { httpServer, io } = createTestServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const client = createAuthenticatedClient(
        `http://localhost:${httpServer.address().port}`
    );

    const doc = new Y.Doc();

    try {
        await waitForConnection(client);

        const update = Y.encodeStateAsUpdate(doc);

        const result = await new Promise((resolve) => {
            client.emit(
                "document-update",
                {
                    documentId: DOCUMENT_A,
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
    const { httpServer, io } = createTestServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const client = createAuthenticatedClient(
        `http://localhost:${httpServer.address().port}`
    );

    try {
        await waitForConnection(client);

        const result = await new Promise((resolve) => {
            client.emit("join-document", { documentId: "" }, resolve);
        });

        assert.equal(result.success, false);
        assert.equal(result.message, "Invalid MongoDB document ID");
    } finally {
        client.close();
        await new Promise((resolve) => io.close(resolve));
    }
});
