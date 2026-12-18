

\# SyncDoc – Real-Time Synchronization



\## Module Owner

Gopika



\## Responsibilities

\- Implement Yjs CRDT synchronization.

\- Configure Socket.io communication.

\- Support simultaneous document editing.

\- Implement user presence and collaboration events.

\- Test synchronization and conflict resolution.



\## Technology Overview



\### Yjs

Yjs is a CRDT library that allows multiple users to edit shared documents and merge concurrent changes.



\### Socket.io

Socket.io provides real-time, bidirectional communication between connected clients and the server.



\### Yjs Awareness

Awareness manages temporary collaboration information such as online users and their presence.



\## Proposed Synchronization Flow



1\. A user opens a document.

2\. The client joins the corresponding document room.

3\. Yjs tracks document changes.

4\. Socket.io transports updates to other connected users.

5\. Yjs merges concurrent changes.

6\. Awareness shares user presence information.



\## Collaboration Events (Proposed)



\- document:join

\- document:update

\- document:leave

\- presence:update



Event names and payloads will be finalized with the backend and frontend team.



\## Testing Plan



\- Single-user document updates.

\- Multiple users editing simultaneously.

\- Concurrent update merging.

\- User joining and leaving.

\- Reconnection and synchronization.



