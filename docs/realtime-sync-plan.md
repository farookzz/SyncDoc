# SyncDoc - Real-Time Synchronization

## Module Owner

Gopika

## Responsibilities

- Implement Yjs CRDT synchronization.
- Configure Socket.io communication.
- Support simultaneous document editing.
- Implement user presence and collaboration events.
- Handle concurrent updates and conflict resolution.
- Implement automatic client reconnection.
- Test synchronization and collaboration features.

## Technologies Used

### Yjs

Yjs is a CRDT library that allows multiple users to edit shared documents and automatically merge concurrent changes.

### Socket.io

Socket.io provides real-time, bidirectional communication between connected clients and the server.

### User Presence

Server-side Maps track connected users in each document room and broadcast join, leave, and editing status events.

### Client Reconnection

Socket.io automatic reconnection handles temporary connection interruptions. After reconnecting, the client rejoins its document room and receives the latest Yjs document state.

## Synchronization Flow

1. A user connects to the Socket.io server.
2. The user joins a document-specific room.
3. The server creates or retrieves the shared Yjs document.
4. The server sends the current document state to the joining client.
5. Clients send document updates through Socket.io.
6. The server applies Yjs updates and broadcasts them to other clients in the same room.
7. Yjs merges concurrent changes.
8. The server tracks active users and editing indicators.
9. If a connection is interrupted, the client automatically attempts to reconnect.
10. After reconnection, the client rejoins the document room and receives the latest document state.
11. When a user disconnects, their presence and editing status are cleaned up.

## Collaboration Events

| Event | Purpose |
|---|---|
| `join-document` | Join a document room |
| `document-sync` | Receive the current Yjs document state |
| `document-update` | Send and receive document updates |
| `active-users` | Receive the current list of active users |
| `user-joined` | Notify others when a user joins |
| `user-left` | Notify others when a user leaves |
| `start-editing` | Notify the server that a user starts editing |
| `editing-started` | Notify other users that editing has started |
| `stop-editing` | Notify the server that a user stops editing |
| `editing-stopped` | Notify other users that editing has stopped |

## Testing

The implementation is tested for:

- Client connection and disconnection.
- Document room isolation.
- Bidirectional Yjs synchronization.
- Simultaneous editing by multiple users.
- Concurrent update merging.
- Duplicate update handling.
- User presence tracking.
- User join and leave notifications.
- Editing indicators.
- Editing status cleanup on disconnection.
- Automatic client reconnection.
- Document room rejoining after reconnection.

## Implementation Status

- Yjs document synchronization: Implemented.
- Socket.io server and client communication: Implemented.
- Shared document management: Implemented.
- Simultaneous editing: Implemented.
- User presence tracking: Implemented.
- Editing indicators: Implemented.
- Disconnect cleanup: Implemented.
- Automatic client reconnection: Implemented.
- Document room rejoining after reconnection: Implemented.
- Automated tests: 28 passed, 0 failed.

## Note

Yjs Awareness is integrated to synchronize user presence information between connected clients. Server-side Maps manage active users and block-level editing indicators, including cleanup when users disconnect.

## Outcome

Implemented real-time document synchronization using Yjs and Socket.io, supporting concurrent editing, document room isolation, user presence, editing indicators, and automatic client reconnection.
