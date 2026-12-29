
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const Y = require("yjs");
const { io: createClient } = require("socket.io-client");
const { createSocketServer } = require("../src/realtime/socket-server");

const JWT_SECRET = "test-secret";
const USER_ID = "507f1f77bcf86cd799439011";
const DOCUMENT_ID = "507f1f77bcf86cd799439014";

test("should synchronize Yjs updates between two Socket.io clients", async () => {
    const token = jwt.sign({ id: USER_ID }, JWT_SECRET);

    const documentModel = {
        findOne: async ({ _id, ownerId }) => {
            if (_id.toString() === DOCUMENT_ID && ownerId === USER_ID) {
                return { _id, ownerId };
            }
            return null;
        }
    };

    const { httpServer, io } = createSocketServer({
        jwtSecret: JWT_SECRET,
        documentModel
    });

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const clientOptions = {
        reconnection: false,
        auth: { token }
    };

    const client1 = createClient(url, clientOptions);
    const client2 = createClient(url, clientOptions);

    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();

    try {
        await Promise.all([
            new Promise((resolve, reject) => {
                client1.once("connect", resolve);
                client1.once("connect_error", reject);
            }),
            new Promise((resolve, reject) => {
                client2.once("connect", resolve);
                client2.once("connect_error", reject);
            })
        ]);

        client1.on("document-sync", ({ update }) => {
            Y.applyUpdate(doc1, new Uint8Array(update), client1);
        });

        client2.on("document-sync", ({ update }) => {
            Y.applyUpdate(doc2, new Uint8Array(update), client2);
        });

        client1.on("document-update", ({ update }) => {
            Y.applyUpdate(doc1, new Uint8Array(update), client1);
        });

        client2.on("document-update", ({ update }) => {
            Y.applyUpdate(doc2, new Uint8Array(update), client2);
        });

        const forwardUpdates = (client, doc) => {
            doc.on("update", (update, origin) => {
                if (origin !== client && client.connected) {
                    client.emit("document-update", {
                        documentId: DOCUMENT_ID,
                        update: Array.from(update)
                    });
                }
            });
        };

        forwardUpdates(client1, doc1);
        forwardUpdates(client2, doc2);

        const joinDocument = (client) =>
            new Promise((resolve, reject) => {
                client.emit(
                    "join-document",
                    { documentId: DOCUMENT_ID },
                    (result) => {
                        if (result.success) resolve();
                        else reject(new Error(result.message));
                    }
                );
            });

        await joinDocument(client1);
        await joinDocument(client2);

        const updateReceived = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Client 2 did not receive the update"));
            }, 3000);

            const check = () => {
                if (doc2.getText("content").toString() === "Hello SyncDoc") {
                    clearTimeout(timeout);
                    resolve();
                }
            };

            doc2.on("update", check);
            check();
        });

        doc1.getText("content").insert(0, "Hello SyncDoc");

        await updateReceived;

        assert.equal(doc1.getText("content").toString(), "Hello SyncDoc");
        assert.equal(doc2.getText("content").toString(), "Hello SyncDoc");
    } finally {
        client1.close();
        client2.close();

        doc1.destroy();
        doc2.destroy();

        await new Promise((resolve) => io.close(resolve));
    }
});
