# SyncDoc

**Collaborative Document Engine with AST Conflict Resolution**

SyncDoc is a collaborative document editing application designed around structured document content. It uses an Abstract Syntax Tree (AST) to represent document blocks and Yjs CRDT with Socket.IO to synchronize editing changes between connected clients.

## Features

- User registration and login with JWT authentication.
- Create, retrieve, list and update documents.
- Structured document content using heading, paragraph and code blocks.
- Real-time document synchronization using Yjs and Socket.IO.
- MongoDB persistence for documents and collaborative Yjs state.
- HTML document export.
- Document ownership checks for authenticated API and collaboration operations.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Token (JWT), bcryptjs |
| Real-time communication | Socket.IO |
| Collaborative state | Yjs CRDT |
| Testing | Node.js built-in test runner |

## Project Structure

```text
SyncDoc/
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── utils/
│       ├── app.js
│       └── server.js
├── Database/
│   ├── models/
│   ├── schemas/
│   └── validators/
├── docs/
│   ├── architecture.md
│   ├── realtime-sync-plan.md
│   ├── socketio-setup-guide.md
│   └── testing-report.md
├── frontend/
│   └── src/
│       ├── components/
│       ├── data/
│       ├── pages/
│       ├── services/
│       └── types/
├── src/
│   └── realtime/
│       ├── shared-document-manager.js
│       ├── socket-server.js
│       └── yjs-persistence.js
├── tests/
├── package.json
└── README.md
```

## Prerequisites

- Node.js and npm.
- MongoDB database accessible through a MongoDB connection URI.
- Git.

## Installation

Clone the repository:

```bash
git clone https://github.com/farookzz/SyncDoc.git
cd SyncDoc
```

Install the root dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd backend
npm install
cd ..
```

Install frontend dependencies:

```bash
cd frontend
npm install
cd ..
```

## Environment Configuration

Create a `.env` file inside the `backend` directory.

Add the following configuration:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_secret
PORT=5000
```

- `MONGO_URI`: MongoDB connection string.
- `JWT_SECRET`: Secret used to sign and verify authentication tokens.
- `PORT`: Backend HTTP port. The default is `5000`.

Do not commit the `.env` file or expose its secret values.

## Running the Application

Run each component in a separate terminal from the project root.

**Terminal 1 — Backend**

```bash
cd backend
npm run dev
```

The backend connects to MongoDB and starts the Express API and Socket.IO server on port `5000` by default.

**Terminal 2 — Frontend**

```bash
cd frontend
npm run dev
```

Open the Vite development URL, normally:

```text
http://localhost:5173
```

**Terminal 3 — Automated Tests**

```bash
npm test
```

## Available Scripts

| Location | Command | Purpose |
|---|---|---|
| Root | `npm test` | Run automated Node.js tests |
| Backend | `npm run dev` | Start backend with Nodemon |
| Backend | `npm start` | Start backend normally |
| Frontend | `npm run dev` | Start Vite development server |
| Frontend | `npm run build` | Type-check and create production build |
| Frontend | `npm run lint` | Run ESLint |
| Frontend | `npm run preview` | Preview production build |

## API Overview

The backend API uses the `/api` prefix.

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend availability |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user and receive a JWT |

### Documents

All document endpoints require a valid JWT bearer token.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/documents` | Create a document |
| GET | `/api/documents` | List the authenticated user's documents |
| GET | `/api/documents/:id` | Retrieve a document |
| PUT | `/api/documents/:id` | Update a document |
| GET | `/api/documents/:id/export?format=html` | Export a document as HTML |

For protected endpoints, provide the token in the request header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## Document Structure

Document content is represented using an AST.

The currently defined block types are:

- `heading`: Heading text with a level from 1 to 6.
- `paragraph`: Regular text content.
- `code`: Code text with a language identifier.

Example:

```json
{
  "type": "document",
  "children": [
    {
      "id": "block-1",
      "type": "heading",
      "level": 1,
      "text": "Welcome to SyncDoc"
    },
    {
      "id": "block-2",
      "type": "paragraph",
      "text": "A collaborative document."
    },
    {
      "id": "block-3",
      "type": "code",
      "language": "javascript",
      "text": "console.log('Hello SyncDoc');"
    }
  ]
}
```

## Real-Time Collaboration

SyncDoc uses Yjs to maintain collaborative document state and Socket.IO to communicate between connected clients.

The current collaboration workflow includes:

1. A client authenticates using a JWT.
2. The client requests access to a document room.
3. The server verifies document ownership.
4. The server restores saved Yjs state from MongoDB when available.
5. The server sends the initial document synchronization update.
6. Clients exchange document updates through Socket.IO.
7. The server applies updates and persists the resulting Yjs state.

## Documentation

Additional technical documentation is available in the `docs/` directory:

- `architecture.md` — System architecture and implementation decisions.
- `realtime-sync-plan.md` — Real-time synchronization planning.
- `socketio-setup-guide.md` — Socket.IO setup information.
- `testing-report.md` — API and integration testing report.

## Current Scope

The verified document export endpoint supports HTML. PDF export and user-presence or cursor-sharing functionality are not documented as completed features.

The frontend API and Socket.IO services currently use localhost URLs for local development.

## Repository

GitHub: https://github.com/farookzz/SyncDoc
