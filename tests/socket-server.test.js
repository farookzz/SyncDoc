const test = require("node:test");
const assert = require("node:assert/strict");
const { io: createClient } = require("socket.io-client");
const { createSocketServer } = require("../src/realtime/socket-server");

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
