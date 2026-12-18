

# Socket.io Server Setup and Connection Guide



## Objective



Set up a Socket.io server and client to establish and test real-time communication in SyncDoc.



# Technologies Used



- Node.js

- Socket.io

- Socket.io Client

- JavaScript



# Socket.io Server



Created `src/realtime/socket-server.js`.



- Creates an HTTP server.

- Attaches Socket.io to the HTTP server.

- Handles client connection events.

- Handles client disconnection events.

- Runs on port 3000 by default.



# Socket.io Client



Created `src/realtime/socket-client.js`.



- Connects to `http://localhost:3000`.

- Displays the socket ID after connecting.

- Disconnects after a successful connection.

- Handles connection errors.



# How to Run



Start the server:



```bash

node src/realtime/socket-server.js

```



Run the client in another terminal:



```bash

node src/realtime/socket-client.js

```



# Automated Testing



Run the individual Socket.io test:



```bash

node --test tests/socket-server.test.js

```



Run all project tests:



```bash

npm test

```



# Test Results



- Total tests: 4

- Passed: 4

- Failed: 0



# Outcome



Successfully configured a Socket.io server and client, verified client connection and disconnection, and implemented automated tests for SD05.



