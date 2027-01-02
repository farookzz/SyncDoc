# SyncDoc — System Architecture

**Project:** Collaborative Document Engine with AST Conflict Resolution
**Document Status:** Implementation Documentation
**Version:** 2.0

## 1. Project Overview

SyncDoc is a collaborative document editing application that allows authenticated users to create, retrieve, update and collaboratively edit structured documents.

Document content is represented using an Abstract Syntax Tree (AST). The current frontend AST definition supports heading, paragraph and code blocks.

Yjs CRDT manages collaborative document state, while Socket.IO transports synchronization updates between connected clients.

MongoDB stores user information, document content and persisted Yjs synchronization state.

The backend provides REST APIs for authentication and document management. It also attaches Socket.IO to the same HTTP server to support real-time collaboration.

## 2. Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 19 + TypeScript | User interface and document editing |
| Frontend tooling | Vite | Development server and production build |
| Backend | Node.js + Express 5 | REST API and server-side application logic |
| Database | MongoDB + Mongoose | User, document and synchronization-state storage |
| Authentication | JWT + bcryptjs | Token authentication and password hashing |
| Real-time communication | Socket.IO | Client connections and document updates |
| Conflict-free synchronization | Yjs CRDT | Collaborative document state |
| Testing | Node.js test runner | Automated tests |

## 3. High-Level System Architecture

```text
                 +---------------------------+
                 |       React Frontend      |
                 |     TypeScript + Vite     |
                 +-------------+-------------+
                               |
                  REST API     |    Socket.IO
                               |
                 +-------------v-------------+
                 |       Express Backend     |
                 |                           |
                 | Authentication Routes     |
                 | Document Routes           |
                 | JWT Middleware            |
                 | Socket.IO Server          |
                 +-------------+-------------+
                               |
                 +-------------v-------------+
                 |          MongoDB          |
                 |                           |
                 | User                      |
                 | Document                  |
                 | DocumentSyncState         |
                 +---------------------------+
```

The Express application and Socket.IO server share the same HTTP server. The default backend port is `5000`.

## 4. Frontend Architecture

The frontend is implemented using React and TypeScript.

### 4.1 Main Responsibilities

- Display the application interface.
- Provide user registration and login screens.
- Display the document browser.
- Render structured heading, paragraph and code blocks.
- Retrieve and update documents through REST APIs.
- Establish authenticated Socket.IO connections.
- Apply and display collaborative document updates.
- Request HTML document exports.

### 4.2 Main Frontend Modules

| Module | Responsibility |
|---|---|
| `App.tsx` | Application routing and main application setup |
| `components/AppLayout.tsx` | Main application layout |
| `components/CollaborativeEditor.tsx` | Collaborative editing integration |
| `components/blocks/` | Structured document block rendering |
| `pages/LoginPage.tsx` | User login |
| `pages/DocumentBrowser.tsx` | Document listing and creation interface |
| `pages/DocumentPage.tsx` | Individual document interface |
| `services/api.ts` | Authenticated REST API requests |
| `services/documents.ts` | Document-related frontend operations |
| `services/socket.ts` | Socket.IO connection management |
| `types/ast.ts` | TypeScript AST definitions |

The frontend currently configures its REST API URL as `http://localhost:5000/api` and its Socket.IO URL as `http://localhost:5000`.

## 5. Backend Architecture

The backend uses Express to handle HTTP requests and Socket.IO for real-time communication.

### 5.1 Main Responsibilities

- Connect to MongoDB.
- Handle user registration and login.
- Verify JWT authentication.
- Provide document management APIs.
- Enforce document ownership.
- Validate document content.
- Convert AST content into HTML.
- Manage authenticated collaborative sessions.
- Persist and restore Yjs document state.

### 5.2 Main Backend Modules

| Module | Responsibility |
|---|---|
| `backend/src/app.js` | Express application and API route registration |
| `backend/src/server.js` | MongoDB connection and HTTP server startup |
| `backend/src/config/database.js` | MongoDB connection configuration |
| `backend/src/controllers/authController.js` | Registration and login |
| `backend/src/controllers/documentController.js` | Document operations and HTML export |
| `backend/src/middleware/authMiddleware.js` | JWT verification |
| `backend/src/routes/authRoutes.js` | Authentication routes |
| `backend/src/routes/documentRoutes.js` | Protected document routes |
| `backend/src/utils/astToHtml.js` | AST-to-HTML conversion |

## 6. Database Architecture

MongoDB is accessed through Mongoose models.

### 6.1 User Model

The `User` model stores:

- Email address.
- Password hash.
- Creation and update timestamps.

Passwords are hashed using bcryptjs before storage. The password hash is excluded from normal model queries by default.

### 6.2 Document Model

The `Document` model stores:

- Document title.
- Structured AST content.
- Document owner ID.
- Creation and update timestamps.

Document content is validated using the AST validator before persistence.

### 6.3 DocumentSyncState Model

The `DocumentSyncState` model stores:

- Document ID.
- Encoded Yjs state as a MongoDB Buffer.
- Creation and update timestamps.

A unique document ID is used for the synchronization-state record.

## 7. AST Document Structure

The AST provides a structured representation of document content.

The current TypeScript definitions include the following node types:

### 7.1 Heading Node

- `id`: Unique block identifier.
- `type`: `heading`.
- `level`: Heading level from 1 to 6.
- `text`: Heading content.

### 7.2 Paragraph Node

- `id`: Unique block identifier.
- `type`: `paragraph`.
- `text`: Paragraph content.

### 7.3 Code Node

- `id`: Unique block identifier.
- `type`: `code`.
- `language`: Code language identifier.
- `text`: Code content.

### 7.4 AST Root

The root structure contains:

- `type`: `document`.
- `children`: An array of supported block nodes.

The backend validates document AST content before accepting it for storage and export.

## 8. Authentication and Authorization

SyncDoc uses JWT-based authentication.

### 8.1 Registration

1. The client sends an email and password.
2. The backend validates the input.
3. The email is normalized.
4. The password is hashed using bcryptjs with 12 salt rounds.
5. The user is stored in MongoDB.

### 8.2 Login

1. The client submits email and password.
2. The backend retrieves the matching user.
3. bcryptjs compares the supplied password with the stored hash.
4. The backend signs a JWT containing the user ID.
5. The token is configured to expire after one hour.

### 8.3 Protected API Requests

Protected document endpoints require:

`Authorization: Bearer <token>`

The authentication middleware verifies the token and attaches the authenticated user ID to the request.

Document queries are scoped to the authenticated owner.

### 8.4 Socket.IO Authentication

Socket.IO clients provide the JWT through the connection authentication payload.

The Socket.IO middleware verifies the token and associates the authenticated user ID with the socket connection.

Document ownership is checked before joining a document room and again before accepting document updates.

## 9. REST API Design

The API uses the `/api` prefix.

### 9.1 Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |

### 9.2 Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |

### 9.3 Document APIs

| Method | Endpoint | Authentication |
|---|---|---|
| POST | `/api/documents` | Required |
| GET | `/api/documents` | Required |
| GET | `/api/documents/:id` | Required |
| PUT | `/api/documents/:id` | Required |
| GET | `/api/documents/:id/export?format=html` | Required |

The document APIs validate input, verify ownership and return appropriate HTTP error responses for invalid requests or inaccessible documents.

## 10. Real-Time Synchronization Architecture

Yjs manages the collaborative document state, while Socket.IO provides communication between clients.

### 10.1 Connection Workflow

1. The frontend retrieves the stored JWT.
2. The frontend establishes a Socket.IO connection.
3. The backend verifies the JWT.
4. The authenticated client requests to join a document.
5. The backend validates the document ID and ownership.
6. The backend obtains or creates the shared Yjs document.
7. Previously persisted Yjs state is restored when available.
8. The server joins the client to the document room.
9. The server sends the initial synchronization update.

### 10.2 Socket.IO Events

| Event | Direction | Purpose |
|---|---|---|
| `join-document` | Client to server | Request access to a document room |
| `document-sync` | Server to client | Send initial Yjs synchronization state |
| `document-update` | Client to server | Submit a collaborative update |
| `document-update` | Server to other room clients | Broadcast an accepted update |

### 10.3 Update Processing

When a client sends a document update:

1. The server validates the document ID.
2. The server checks that the client has joined the document room.
3. The server validates the update payload.
4. Document ownership is checked again.
5. The Yjs update is applied to the shared document.
6. The updated state is saved to MongoDB.
7. The update is broadcast to other clients in the room.
8. The sender receives an acknowledgement.

Persistence operations for a document are queued to avoid overlapping saves.

## 11. Persistence and Restoration

Yjs synchronization state is stored separately from the document's AST content.

The persistence module provides two main operations:

- `saveDocumentState`: Encodes the current Yjs document state and stores it in MongoDB.
- `restoreDocumentState`: Retrieves the saved state and applies it to the Yjs document.

During the document joining workflow, saved state is restored before the initial synchronization update is sent to the client.

## 12. Document Export Pipeline

The currently implemented export format is HTML.

The export workflow is:

1. The authenticated user requests an HTML export.
2. The backend validates the document ID and ownership.
3. The backend validates the AST structure.
4. The AST-to-HTML utility converts supported blocks.
5. Text and code content are HTML-escaped.
6. The backend returns an HTML file attachment.

The supported AST conversions are:

| AST Node | HTML Output |
|---|---|
| Heading | `h1` to `h6` |
| Paragraph | `p` |
| Code | `pre` and `code` |

PDF export is not part of the currently verified API implementation.

## 13. Error Handling and Validation

The backend validates:

- Registration and login input.
- Email format and password requirements.
- Document titles and document content.
- MongoDB document IDs.
- AST structure.
- JWT authentication.
- Document ownership.
- Socket.IO document membership and update payloads.
- Supported HTML export format.

The API uses HTTP status codes such as `400`, `401`, `404`, `409` and `500` to represent different error conditions.

## 14. Testing and Verification

The project includes automated tests using Node.js's built-in test runner.

The SD39 testing report records:

- Automated test execution.
- Authentication and document API checks.
- Invalid request and error handling checks.
- Frontend build and lint verification.
- Real-time collaboration testing with two browser sessions.
- Persistence verification after reopening a document.

Refer to `docs/testing-report.md` for the recorded testing details.

## 15. Team Ownership

The initial project responsibility allocation is:

| Member | Responsibility |
|---|---|
| Irfan | Team Lead and Backend Integration |
| Gopika | Real-Time Synchronization |
| Snigdha | Database, AST and Transformation |
| Nandani | Frontend and Editor UI |

## 16. Implementation Status and Future Work

The following table separates verified implementation from areas that still require implementation or confirmation.

| Area | Current Status |
|---|---|
| Authentication and JWT | Implemented |
| Document CRUD APIs | Implemented |
| AST validation | Implemented |
| HTML export | Implemented |
| Socket.IO authentication | Implemented |
| Document room management | Implemented |
| Yjs synchronization | Implemented |
| MongoDB Yjs persistence | Implemented |
| PDF export | Not implemented in verified API |
| Cursor and user presence | Not verified as implemented |
| Production deployment configuration | Requires further configuration and verification |

## 17. Development Workflow

- Developers work on feature branches.
- Changes are submitted through GitHub Pull Requests.
- Shared interfaces and document structures should be reviewed before integration.
- The team lead reviews and approves integration changes.
- Automated tests and relevant frontend checks should be run before merging.

---

**End of Architecture Documentation**
