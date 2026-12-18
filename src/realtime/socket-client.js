const { io } = require("socket.io-client");

const socket = io("http://localhost:3000");

socket.on("connect", () => {
    console.log(`Connected successfully! Socket ID: ${socket.id}`);

    socket.disconnect();
});

socket.on("disconnect", (reason) => {
    console.log(`Disconnected: ${reason}`);
});

socket.on("connect_error", (error) => {
    console.error("Connection failed:", error.message);
    process.exitCode = 1;
});
