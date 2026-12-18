
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/database");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  app.listen(PORT, () => {
    console.log(`SyncDoc server is running on port ${PORT}`);
  });

  const connected = await connectDB();

  if (!connected) {
    console.warn(
      "Server is running without database connectivity. Database operations may fail."
    );
  }
};

startServer();
