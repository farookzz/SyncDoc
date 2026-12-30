
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { io: createClient } = require("socket.io-client");
const { createSocketServer } = require("../src/realtime/socket-server");

const JWT_SECRET = "test-secret";
const USER_ID = "507f1f77bcf86cd799439011";

test("should accept an authenticated client connection and handle disconnection", async () => {
    const token = jwt.sign(
        { id: USER_ID },
        JWT_SECRET
    );

    const { httpServer, io } = createSocketServer({
        jwtSecret: JWT_SECRET
    });

    await new Promise((resolve) => httpServer.listen(0, resolve));

    const client = createClient(
        `http://localhost:${httpServer.address().port}`,
        {
            reconnection: false,
            auth: { token }
        }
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

        await new Promise((resolve) => {
            io.close(resolve);
        });
    }
});
