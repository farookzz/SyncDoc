
const test = require("node:test");
const assert = require("node:assert/strict");
const Y = require("yjs");
const { io: createClient } = require("socket.io-client");
const { createSocketServer } = require("../src/realtime/socket-server");

test("should synchronize bidirectional and concurrent Yjs updates between two Socket.io clients", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const documentId = "realtime-test-document";

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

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
                        documentId,
                        update: Array.from(update)
                    });
                }
            });
        };

        forwardUpdates(client1, doc1);
        forwardUpdates(client2, doc2);

        const joinDocument = (client) =>
            new Promise((resolve, reject) => {
                client.emit("join-document", { documentId }, (result) => {
                    if (result.success) resolve();
                    else reject(new Error(result.message));
                });
            });

        await joinDocument(client1);
        await joinDocument(client2);

        
        doc1.getText("content").insert(0, "Hello SyncDoc");

        
        await new Promise((resolve, reject) => {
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

        assert.equal(doc1.getText("content").toString(), "Hello SyncDoc");
        assert.equal(doc2.getText("content").toString(), "Hello SyncDoc");
                
        doc2.getText("content").insert(
            doc2.getText("content").length,
            " from Client 2"
        );

        
        await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Client 1 did not receive the update"));
            }, 3000);

            const check = () => {
                if (
                    doc1.getText("content").toString() ===
                    "Hello SyncDoc from Client 2"
                ) {
                    clearTimeout(timeout);
                    resolve();
                }
            };

            doc1.on("update", check);
            check();
        });

        assert.equal(
            doc1.getText("content").toString(),
            "Hello SyncDoc from Client 2"
        );

        assert.equal(
            doc2.getText("content").toString(),
            "Hello SyncDoc from Client 2"
        );
        
        const waitForConvergence = new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Concurrent edits did not converge"));
            }, 3000);

            const check = () => {
                const text1 = doc1.getText("content").toString();
                const text2 = doc2.getText("content").toString();

                if (
                    text1 === text2 &&
                    text1.includes(" Edit by Client 1") &&
                    text1.includes(" Edit by Client 2")
                ) {
                    clearTimeout(timeout);
                    resolve();
                }
            };

            doc1.on("update", check);
            doc2.on("update", check);
        });

        
        doc1.getText("content").insert(
            doc1.getText("content").length,
            " Edit by Client 1"
        );

        doc2.getText("content").insert(
            doc2.getText("content").length,
            " Edit by Client 2"
        );

        await waitForConvergence;

        const finalText1 = doc1.getText("content").toString();
        const finalText2 = doc2.getText("content").toString();

        assert.equal(finalText1, finalText2);
        assert.ok(finalText1.includes("Edit by Client 1"));
        assert.ok(finalText1.includes("Edit by Client 2"));
    } finally {
        client1.close();
        client2.close();
        doc1.destroy();
        doc2.destroy();
        await new Promise((resolve) => io.close(resolve));
    }
});
