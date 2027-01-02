const test = require("node:test");
const assert = require("node:assert/strict");
const { io: createClient } = require("socket.io-client");
const { createSocketServer } = require("../src/realtime/socket-server");
const Y = require("yjs");

test("should accept a client connection and handle disconnection", async () => {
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

        assert.equal(client.connected, true);

        const disconnected = new Promise((resolve) => {
            client.once("disconnect", resolve);
        });

        client.disconnect();

        await disconnected;
        assert.equal(client.connected, false);
    } finally {
        client.close();
        io.close();
    }
});

test("should automatically reconnect and rejoin the document room", {
    timeout: 10000
}, async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const client = createClient(
        `http://localhost:${httpServer.address().port}`,
        {
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 100,
            reconnectionDelayMax: 200
        }
    );

    let syncCount = 0;
    let resolveFirstSync;
    let resolveSecondSync;

    const firstSync = new Promise((resolve) => {
        resolveFirstSync = resolve;
    });

    const secondSync = new Promise((resolve) => {
        resolveSecondSync = resolve;
    });

    client.on("document-sync", (data) => {
        syncCount++;

        if (syncCount === 1) resolveFirstSync(data);
        if (syncCount === 2) resolveSecondSync(data);
    });

    client.on("connect", () => {
        client.emit("join-document", {
            documentId: "reconnection-test",
            user: {
                id: "user-1",
                name: "Test User"
            }
        }, (response) => {
            assert.equal(response.success, true);
        });
    });

    try {
        await firstSync;

        assert.equal(client.connected, true);

        // Simulate an unexpected transport disconnection.
        const serverSocket = io.sockets.sockets.get(client.id);

        assert.ok(serverSocket, "Server socket should exist");

        serverSocket.conn.close();

        // Wait for automatic reconnection and document synchronization.
        const syncData = await secondSync;

        assert.equal(client.connected, true);
        assert.equal(syncData.documentId, "reconnection-test");
        assert.ok(syncData.update);
        assert.equal(syncCount, 2);
    } finally {
        client.close();
        io.close();
    }
});

test("should restore the latest document content after reconnection", {
    timeout: 15000
}, async () => {
    const { httpServer, io } = createSocketServer();

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const url = `http://localhost:${httpServer.address().port}`;

    const clientA = createClient(url, {
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 100,
        reconnectionDelayMax: 200
    });

    const clientB = createClient(url, {
        reconnection: false
    });

    const documentId = "reconnection-content-test";
    const docA = new Y.Doc();
    const docB = new Y.Doc();

    let syncCountA = 0;
    let resolveFirstSync;
    let resolveSecondSync;

    const firstSync = new Promise((resolve) => {
        resolveFirstSync = resolve;
    });

    const secondSync = new Promise((resolve) => {
        resolveSecondSync = resolve;
    });

    const waitForConnection = (client) =>
        new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });

    const joinDocument = (client) =>
        new Promise((resolve, reject) => {
            client.emit("join-document", {
                documentId,
                user: {
                    id: client === clientA ? "user-A" : "user-B",
                    name: client === clientA ? "User A" : "User B"
                }
            }, (response) => {
                if (response.success) resolve();
                else reject(new Error(response.message));
            });
        });

    clientA.on("document-sync", (data) => {
        Y.applyUpdate(docA, new Uint8Array(data.update));

        syncCountA++;

        if (syncCountA === 1) resolveFirstSync();
        if (syncCountA === 2) resolveSecondSync();
    });

    clientA.on("connect", () => {
        joinDocument(clientA).catch((error) => {
            console.error("Client A join failed:", error);
        });
    });

    try {
        await Promise.all([
            waitForConnection(clientA),
            waitForConnection(clientB)
        ]);

        await Promise.all([
            joinDocument(clientB)
        ]);

        await firstSync;

        // Disconnect Client A unexpectedly.
        const serverSocket = io.sockets.sockets.get(clientA.id);

        assert.ok(serverSocket, "Client A should exist on the server");

        const disconnected = new Promise((resolve) => {
            clientA.once("disconnect", resolve);
        });

        serverSocket.conn.close();

        await disconnected;

        // Client B edits while Client A is disconnected.
        docB.getText("content").insert(0, "Updated while disconnected");

        const update = Y.encodeStateAsUpdate(docB);

        await new Promise((resolve, reject) => {
            clientB.emit("document-update", {
                documentId,
                update: Array.from(update)
            }, (response) => {
                if (response.success) resolve();
                else reject(new Error(response.message));
            });
        });

        // Wait for Client A to reconnect and receive the latest state.
        await secondSync;

        assert.equal(clientA.connected, true);

        assert.equal(
            docA.getText("content").toString(),
            "Updated while disconnected"
        );

        assert.equal(syncCountA, 2);
    } finally {
        clientA.close();
        clientB.close();
        docA.destroy();
        docB.destroy();
        io.close();
    }
});
