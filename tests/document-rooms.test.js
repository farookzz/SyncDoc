
const test = require("node:test");
const assert = require("node:assert/strict");
const Y = require("yjs");
const {
    Awareness,
    encodeAwarenessUpdate,
    applyAwarenessUpdate
} = require("y-protocols/awareness");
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

test("should track active users and broadcast join and leave events", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

    const documentId = "presence-test-document";

    const waitForConnection = (client) =>
        new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

    const joinDocument = (client, user) =>
        new Promise((resolve, reject) => {
            client.emit(
                "join-document",
                { documentId, user },
                (result) => {
                    if (result.success) resolve();
                    else reject(new Error(result.message));
                }
            );
        });

    const waitForEvent = (client, eventName) =>
        new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error(`Timed out waiting for ${eventName}`));
            }, 2000);

            client.once(eventName, (data) => {
                clearTimeout(timeout);
                resolve(data);
            });
        });

    try {
        await Promise.all([
            waitForConnection(client1),
            waitForConnection(client2)
        ]);

        // First user joins.
        const firstActiveUsers = waitForEvent(client1, "active-users");

        await joinDocument(client1, {
            id: "user-1",
            name: "Alice"
        });

        const firstPresence = await firstActiveUsers;

        assert.equal(firstPresence.documentId, documentId);
        assert.equal(firstPresence.users.length, 1);
        assert.equal(firstPresence.users[0].userId, "user-1");
        assert.equal(firstPresence.users[0].name, "Alice");

        // Listen for the second user's join event.
        const userJoined = waitForEvent(client1, "user-joined");
        const secondActiveUsers = waitForEvent(client2, "active-users");

        await joinDocument(client2, {
            id: "user-2",
            name: "Bob"
        });

        const joinedData = await userJoined;
        const activeUsersData = await secondActiveUsers;

        assert.equal(joinedData.documentId, documentId);
        assert.equal(joinedData.user.userId, "user-2");
        assert.equal(joinedData.user.name, "Bob");

        assert.equal(activeUsersData.users.length, 2);
        assert.deepEqual(
            activeUsersData.users.map((user) => user.userId).sort(),
            ["user-1", "user-2"]
        );

        // Listen for the second user's departure.
        const userLeft = waitForEvent(client1, "user-left");

        client2.disconnect();

        const leftData = await userLeft;

        assert.equal(leftData.documentId, documentId);
        assert.equal(leftData.user.userId, "user-2");
        assert.equal(leftData.user.name, "Bob");
    } finally {
        client1.close();
        client2.close();

        await new Promise((resolve) => io.close(resolve));
    }
});

test("should keep user presence isolated between document rooms", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const clientA = createClient(url, { reconnection: false });
    const clientB = createClient(url, { reconnection: false });

    const joinDocument = (client, documentId, user) =>
        new Promise((resolve, reject) => {
            client.emit("join-document", { documentId, user }, (result) => {
                if (result.success) resolve();
                else reject(new Error(result.message));
            });
        });

    const waitForActiveUsers = (client) =>
        new Promise((resolve, reject) => {
            const timeout = setTimeout(
                () => reject(new Error("Active users event timed out")),
                2000
            );

            client.once("active-users", (data) => {
                clearTimeout(timeout);
                resolve(data);
            });
        });

    try {
        await Promise.all([
            new Promise((resolve, reject) => {
                clientA.once("connect", resolve);
                clientA.once("connect_error", reject);
            }),
            new Promise((resolve, reject) => {
                clientB.once("connect", resolve);
                clientB.once("connect_error", reject);
            })
        ]);

        const activeA = waitForActiveUsers(clientA);
        await joinDocument(clientA, "document-A", {
            id: "alice",
            name: "Alice"
        });

        const resultA = await activeA;

        const activeB = waitForActiveUsers(clientB);
        await joinDocument(clientB, "document-B", {
            id: "bob",
            name: "Bob"
        });

        const resultB = await activeB;

        assert.deepEqual(
            resultA.users.map((user) => user.userId),
            ["alice"]
        );

        assert.deepEqual(
            resultB.users.map((user) => user.userId),
            ["bob"]
        );
    } finally {
        clientA.close();
        clientB.close();
        await new Promise((resolve) => io.close(resolve));
    }
});

test("should broadcast when a user starts editing", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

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

        client1.emit("join-document", {
            documentId: "editing-test",
            user: { id: "user-1", name: "User One" }
        });

        client2.emit("join-document", {
            documentId: "editing-test",
            user: { id: "user-2", name: "User Two" }
        });

        await new Promise((resolve) => setTimeout(resolve, 100));

        const editingStarted = new Promise((resolve) => {
            client2.once("editing-started", resolve);
        });

        client1.emit("start-editing", {
            documentId: "editing-test"
        });

        const event = await editingStarted;

        assert.equal(event.documentId, "editing-test");
        assert.equal(event.user.userId, "user-1");
        assert.equal(event.user.name, "User One");
    } finally {
        client1.disconnect();
        client2.disconnect();

        await new Promise((resolve) => io.close(resolve));
    }
});
test("should broadcast when a user stops editing", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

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

        client1.emit("join-document", {
            documentId: "editing-test",
            user: { id: "user-1", name: "User One" }
        });

        client2.emit("join-document", {
            documentId: "editing-test",
            user: { id: "user-2", name: "User Two" }
        });

        await new Promise((resolve) => setTimeout(resolve, 100));

        client1.emit("start-editing", {
            documentId: "editing-test"
        });

        await new Promise((resolve) => setTimeout(resolve, 100));

        const editingStopped = new Promise((resolve) => {
            client2.once("editing-stopped", resolve);
        });

        client1.emit("stop-editing", {
            documentId: "editing-test"
        });

        const event = await editingStopped;

        assert.equal(event.documentId, "editing-test");
        assert.equal(event.user.userId, "user-1");
        assert.equal(event.user.name, "User One");
    } finally {
        client1.disconnect();
        client2.disconnect();

        await new Promise((resolve) => io.close(resolve));
    }
});
test("should keep editing indicators isolated between document rooms", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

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

        client1.emit("join-document", {
            documentId: "document-A",
            user: { id: "user-1", name: "User One" }
        });

        client2.emit("join-document", {
            documentId: "document-B",
            user: { id: "user-2", name: "User Two" }
        });

        await new Promise((resolve) => setTimeout(resolve, 100));

        let receivedEditingEvent = false;

        client2.on("editing-started", () => {
            receivedEditingEvent = true;
        });

        client1.emit("start-editing", {
            documentId: "document-A"
        });

        await new Promise((resolve) => setTimeout(resolve, 150));

        assert.equal(receivedEditingEvent, false);
    } finally {
        client1.disconnect();
        client2.disconnect();

        await new Promise((resolve) => io.close(resolve));
    }
});
test("should clear editing status when a user disconnects", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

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

        client1.emit("join-document", {
            documentId: "disconnect-test",
            user: { id: "user-1", name: "User One" }
        });

        client2.emit("join-document", {
            documentId: "disconnect-test",
            user: { id: "user-2", name: "User Two" }
        });


        const editingStarted = new Promise((resolve) => {
            client2.once("editing-started", resolve);
        });

        client1.emit("start-editing", {
            documentId: "disconnect-test"
        });

        await editingStarted;

        const editingStopped = new Promise((resolve) => {
            client2.once("editing-stopped", resolve);
        });

        client1.disconnect();

        const event = await editingStopped;

        assert.equal(event.documentId, "disconnect-test");
        assert.equal(event.user.userId, "user-1");
        assert.equal(event.user.name, "User One");
    } finally {
        client1.disconnect();
        client2.disconnect();

        await new Promise((resolve) => io.close(resolve));
    }
});
test("should broadcast block-level editing indicators", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

    const join = (client, user) => new Promise((resolve, reject) => {
        client.emit("join-document", {
            documentId: "block-edit-test",
            user
        }, (result) => {
            if (result.success) resolve();
            else reject(new Error(result.message));
        });
    });

    try {
        await Promise.all([client1, client2].map(client =>
            new Promise((resolve, reject) => {
                client.once("connect", resolve);
                client.once("connect_error", reject);
            })
        ));

        await join(client1, { id: "user-1", name: "Alice" });
        await join(client2, { id: "user-2", name: "Bob" });

        const started = new Promise(resolve =>
            client2.once("block-editing-started", resolve)
        );

        client1.emit("start-editing", {
            documentId: "block-edit-test",
            blockId: "block-101"
        });

        const event = await started;

        assert.equal(event.documentId, "block-edit-test");
        assert.equal(event.blockId, "block-101");
        assert.equal(event.user.userId, "user-1");
    } finally {
        client1.close();
        client2.close();
        await new Promise(resolve => io.close(resolve));
    }
});

test("should broadcast block editing stopped when a user disconnects", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

    const join = (client, user) => new Promise((resolve, reject) => {
        client.emit("join-document", {
            documentId: "block-disconnect-test",
            user
        }, (result) => {
            if (result.success) resolve();
            else reject(new Error(result.message));
        });
    });

    try {
        await Promise.all([client1, client2].map(client =>
            new Promise((resolve, reject) => {
                client.once("connect", resolve);
                client.once("connect_error", reject);
            })
        ));

        await join(client1, { id: "user-1", name: "Alice" });
                await join(client2, { id: "user-2", name: "Bob" });

        const stopped = new Promise(resolve =>
            client2.once("block-editing-stopped", resolve)
        );

        const started = new Promise(resolve =>
            client2.once("block-editing-started", resolve)
        );

        client1.emit("start-editing", {
            documentId: "block-disconnect-test",
            blockId: "block-202"
        });

        await started;
        client1.disconnect();

        const event = await stopped;

        assert.equal(event.documentId, "block-disconnect-test");
        assert.equal(event.blockId, "block-202");
        assert.equal(event.user.userId, "user-1");
    } finally {
        client1.close();
        client2.close();
        await new Promise(resolve => io.close(resolve));
    }
});
test("should synchronize Yjs awareness between users in the same document", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();
    const awareness1 = new Awareness(doc1);
    const awareness2 = new Awareness(doc2);

    awareness1.setLocalStateField("user", {
        id: "user-1",
        name: "Alice"
    });

    awareness2.setLocalStateField("user", {
        id: "user-2",
        name: "Bob"
    });

    const join = (client, user) => new Promise((resolve, reject) => {
        client.emit("join-document", {
            documentId: "awareness-test",
            user
        }, (result) => {
            if (result.success) resolve();
            else reject(new Error(result.message));
        });
    });

    try {
        await Promise.all([client1, client2].map(client =>
            new Promise((resolve, reject) => {
                client.once("connect", resolve);
                client.once("connect_error", reject);
            })
        ));

        await join(client1, { id: "user-1", name: "Alice" });
        await join(client2, { id: "user-2", name: "Bob" });

        const awarenessReceived = new Promise(resolve => {
            client2.once("awareness-update", ({ update }) => {
                applyAwarenessUpdate(
                    awareness2,
                    new Uint8Array(update),
                    "server"
                );
                resolve();
            });
        });

        client1.emit("awareness-update", {
            documentId: "awareness-test",
            update: encodeAwarenessUpdate(
                awareness1,
                [doc1.clientID]
            )
        });

        await awarenessReceived;

        assert.equal(
            awareness2.getStates().get(doc1.clientID).user.name,
            "Alice"
        );
    } finally {
        client1.close();
        client2.close();
        awareness1.destroy();
        awareness2.destroy();
        doc1.destroy();
        doc2.destroy();
        await new Promise(resolve => io.close(resolve));
    }
});

test("should remove disconnected users from Yjs awareness", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise(resolve => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();

    const awareness1 = new Awareness(doc1);
    const awareness2 = new Awareness(doc2);

    awareness1.setLocalStateField("user", {
        id: "user-1",
        name: "Alice"
    });

    awareness2.setLocalStateField("user", {
        id: "user-2",
        name: "Bob"
    });

    const documentId = "awareness-disconnect-test";

    const join = (client, user) => new Promise((resolve, reject) => {
        client.emit("join-document", { documentId, user }, result => {
            if (result.success) resolve();
            else reject(new Error(result.message));
        });
    });

    try {
        await Promise.all([client1, client2].map(client =>
            new Promise((resolve, reject) => {
                client.once("connect", resolve);
                client.once("connect_error", reject);
            })
        ));

        await join(client1, { id: "user-1", name: "Alice" });
        await join(client2, { id: "user-2", name: "Bob" });

        const initialUpdate = new Promise(resolve => {
            client2.once("awareness-update", ({ update }) => {
                applyAwarenessUpdate(
                    awareness2,
                    new Uint8Array(update),
                    "server"
                );
                resolve();
            });
        });

        client1.emit("awareness-update", {
            documentId,
            update: encodeAwarenessUpdate(awareness1, [doc1.clientID])
        });

        await initialUpdate;

        assert.equal(
            awareness2.getStates().has(doc1.clientID),
            true
        );

        const cleanupUpdate = new Promise(resolve => {
            client2.once("awareness-update", ({ update }) => {
                applyAwarenessUpdate(
                    awareness2,
                    new Uint8Array(update),
                    "server"
                );
                resolve();
            });
        });

        client1.disconnect();

        await cleanupUpdate;

        assert.equal(
            awareness2.getStates().has(doc1.clientID),
            false
        );

        assert.equal(
            awareness2.getStates().has(doc2.clientID),
            true
        );
    } finally {
        client1.close();
        client2.close();
        awareness1.destroy();
        awareness2.destroy();
        doc1.destroy();
        doc2.destroy();
        await new Promise(resolve => io.close(resolve));
    }
});

test("should preserve simultaneous edits from two Socket.io users", async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;
    const documentId = "concurrent-socket-edit-test";

    const client1 = createClient(url, { reconnection: false });
    const client2 = createClient(url, { reconnection: false });

    const doc1 = new Y.Doc();
    const doc2 = new Y.Doc();

    const waitForConnection = (client) =>
        new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

    const joinDocument = (client, user) =>
        new Promise((resolve, reject) => {
            client.emit("join-document", {
                documentId,
                user
            }, (result) => {
                if (result.success) resolve();
                else reject(new Error(result.message));
            });
        });

  const waitForConvergence = () =>
    new Promise((resolve, reject) => {
        const cleanup = () => {
            clearTimeout(timeout);
            doc1.off("update", check);
            doc2.off("update", check);
        };

        const timeout = setTimeout(() => {
            cleanup();
            reject(new Error("Timed out waiting for concurrent update"));
        }, 5000);

        const check = () => {
            const text1 = doc1.getText("content").toString();
            const text2 = doc2.getText("content").toString();

            const bothEditsPreserved =
                text1.includes("Hello ") &&
                text1.includes("World!") &&
                text2.includes("Hello ") &&
                text2.includes("World!");

            if (bothEditsPreserved && text1 === text2) {
                cleanup();
                resolve(text1);
            }
        };

        doc1.on("update", check);
        doc2.on("update", check);

        check();
    });

    client1.on("document-update", ({ update }) => {
        Y.applyUpdate(doc1, new Uint8Array(update));
    });

    client2.on("document-update", ({ update }) => {
        Y.applyUpdate(doc2, new Uint8Array(update));
    });

    try {
        await Promise.all([
            waitForConnection(client1),
            waitForConnection(client2)
        ]);

        await joinDocument(client1, {
            id: "user-1",
            name: "Alice"
        });

        await joinDocument(client2, {
            id: "user-2",
            name: "Bob"
        });

        // Both users edit independently at the same time.
        doc1.getText("content").insert(0, "Hello ");
        doc2.getText("content").insert(0, "World!");

        const convergence = waitForConvergence();

const update1 = Y.encodeStateAsUpdate(doc1);
const update2 = Y.encodeStateAsUpdate(doc2);

const sendUpdate = (client, update) =>
    new Promise((resolve, reject) => {
        client.emit("document-update", {
            documentId,
            update: Array.from(update)
        }, (result) => {
            if (result.success) resolve();
            else reject(new Error(result.message));
        });
    });

await Promise.all([
    sendUpdate(client1, update1),
    sendUpdate(client2, update2)
]);

const mergedText = await convergence;

assert.ok(mergedText.includes("Hello "));
assert.ok(mergedText.includes("World!"));

assert.equal(
    doc1.getText("content").toString(),
    doc2.getText("content").toString()
);

assert.equal(mergedText.length, 12);
    } finally {
        client1.close();
        client2.close();

        doc1.destroy();
        doc2.destroy();

        await new Promise((resolve) => io.close(resolve));
    }
});
