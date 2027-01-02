# SyncDoc - Real-Time Synchronization Setup Guide

## Objective

Implement real-time collaborative document synchronization using Yjs and Socket.io, supporting simultaneous editing, user presence, editing indicators, and automatic client reconnection.

## Technologies Used

- Node.js
- Yjs
- Socket.io
- Socket.io Client
- JavaScript

## Project Components

### 1. Socket.io Server

File: `src/realtime/socket-server.js`

Responsibilities:

- Creates an HTTP server and attaches Socket.io.
- Handles client connections and disconnections.
- Manages document-specific rooms.
- Sends initial Yjs document state to clients.
- Receives and broadcasts document updates.
- Tracks active users in each document room.
- Broadcasts user join and leave events.
- Tracks editing indicators.
- Cleans up user presence and editing status on disconnection.

### 2. Shared Document Manager

File: `src/realtime/shared-document-manager.js`

Responsibilities:

- Creates and manages shared Yjs documents.
- Retrieves existing documents.
- Lists document IDs.
- Deletes documents.
- Keeps multiple documents independent.

### 3. Socket.io Client

File: `src/realtime/socket-client.js`

Responsibilities:

- Connects to the Socket.io server.
- Displays the socket ID after connecting.
- Handles connection errors.
- Automatically retries after connection interruptions.
- Rejoins the document room after reconnection.
- Receives the latest Yjs document state after joining.
- Logs reconnection attempts and results.

## Collaboration Events

| Event | Description |
|---|---|
| `join-document` | Joins a document room |
| `document-sync` | Sends the current document state |
| `document-update` | Exchanges Yjs document updates |
| `active-users` | Sends the active user list |
| `user-joined` | Notifies other users about a new user |
| `user-left` | Notifies other users when a user leaves |
| `start-editing` | Signals that a user starts editing |
| `editing-started` | Broadcasts editing activity |
| `stop-editing` | Signals that a user stops editing |
| `editing-stopped` | Broadcasts that editing has stopped |

## How to Run

Start the Socket.io server:

```bash
node src/realtime/socket-server.js
```

The default server port is 3000.

Run the client in another terminal:

```bash
node src/realtime/socket-client.js
```

The client remains connected and automatically attempts to reconnect if the server connection is interrupted.

After reconnecting, it rejoins the document room and receives the latest document state.

## Testing Reconnection Manually

1. Start the Socket.io server.
2. Start the client in a separate terminal.
3. Confirm the initial connection and document synchronization.
4. Stop the server using Ctrl+C.
5. Observe the client's reconnection attempts.
6. Restart the server.
7. Verify that the client reconnects, rejoins the document room, and receives the latest document state.

## Automated Testing

Run the complete test suite:

```bash
node --test --test-timeout=10000
```

Run document room and collaboration tests separately:

```bash
node --test tests/document-rooms.test.js
```

Run Socket.io connection tests:

```bash
node --test tests/socket-server.test.js
```

## Test Coverage

The automated tests cover:

- Socket.io client connection and disconnection.
- Shared document creation and management.
- Document room isolation.
- Bidirectional Yjs synchronization.
- Simultaneous editing between clients.
- Concurrent update merging and ordering.
- Duplicate update handling.
- Active user tracking.
- User join and leave notifications.
- Editing start and stop events.
- Editing status cleanup on disconnection.
- Automatic client reconnection.
- Document room rejoining after reconnection.

## Latest Test Results

Full test suite:

- Total tests: 28
- Passed: 28
- Failed: 0

## Implementation Note

Yjs Awareness is integrated to synchronize user presence between connected clients. Server-side Maps manage active users and block-level editing indicators, including cleanup when users disconnect.

## Outcome

Successfully implemented real-time document synchronization with Yjs and Socket.io, including concurrent editing, document room isolation, user presence, editing indicators, and automatic client reconnection.
