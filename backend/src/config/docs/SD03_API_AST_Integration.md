
# SyncDoc – SD03 API and AST Integration Contract

Project: SyncDoc
Module: Backend and Integration
Prepared by: Irfan (Team Lead)
Branch: feature/api-integration
Version: 1.1
Status: Proposed for Team Review

---

## 1. Purpose

This document defines the proposed common API and Abstract Syntax Tree (AST) structure for SyncDoc.

It establishes how the frontend, backend, database, and real-time synchronization modules communicate while creating, retrieving, updating, and storing documents.

The team will review and agree on this contract before implementation.

## 2. System Architecture

The document workflow follows this structure:

1. Frontend sends document requests to the backend.
2. Backend validates the request and checks authentication.
3. Backend processes the document data.
4. AST data is validated using the agreed AST validation module.
5. Valid document data is stored or retrieved through the database module.
6. Backend returns the result to the frontend.
7. Real-time collaboration is handled through the Yjs and Socket.io integration.

## 3. Document Data Structure

A document contains the following fields:

| Field | Type | Description |
|---|---|---|
| id | String | Unique document identifier |
| title | String | Document title |
| content | Object | Document content in AST JSON format |
| ownerId | String | ID of the authenticated document owner |
| createdAt | Date | Document creation timestamp |
| updatedAt | Date | Last modification timestamp |

The database generates the document ID and timestamps.

MongoDB's `_id` will be mapped to `id` in API responses.

The ownerId must come from the authenticated user context, not directly from an untrusted request body.

Authentication middleware is an integration dependency and must be connected before authenticated document operations are considered complete.

## 4. AST JSON Structure

### 4.1 Root Structure

Every document must have one root node with:

- type: document
- children: Array of document blocks

Example:

```json
{
  "type": "document",
  "children": [
    {
      "id": "block-001",
      "type": "heading",
      "level": 1,
      "text": "Welcome to SyncDoc"
    },
    {
      "id": "block-002",
      "type": "paragraph",
      "text": "A collaborative document editor."
    },
    {
      "id": "block-003",
      "type": "code",
      "language": "javascript",
      "text": "console.log('Hello SyncDoc');"
    }
  ]
}
```

### 4.2 Initial Node Types

| Node Type | Required Properties | Purpose |
|---|---|---|
| document | type, children | Root of the document |
| heading | id, type, level, text | Heading content |
| paragraph | id, type, text | Normal text |
| code | id, type, language, text | Code block |

### 4.3 AST Rules

1. Every document must have exactly one document root.
2. The root must contain a children array.
3. Root children must contain supported document block nodes.
4. Every block must have a unique ID within its document.
5. Heading level must be an integer between 1 and 6.
6. Code blocks must include a non-empty language field.
7. Text content must be a string.
8. Unsupported node types must be rejected.
9. Initial heading, paragraph, and code nodes are leaf nodes and must not contain children.
10. Future container nodes may support nested children. Their structure and validation rules must be agreed upon before implementation.
11. The validator must recursively validate children when approved container nodes are introduced.

The initial supported node types are heading, paragraph, and code. Additional node types can be introduced through a team-approved, versioned contract update.

## 5. API Endpoints

Base path: /api/documents

### 5.1 Create Document

Method: POST

Endpoint: /api/documents

Purpose: Create a new document.

Request body:

```json
{
  "title": "My First Document",
  "content": {
    "type": "document",
    "children": []
  }
}
```

The client must not provide ownerId, createdAt, or updatedAt as trusted values.

Successful response:

HTTP 201 – Created

```json
{
  "status": "success",
  "message": "Document created successfully",
  "data": {
    "id": "generated_document_id",
    "title": "My First Document",
    "content": {
      "type": "document",
      "children": []
    },
    "ownerId": "authenticated_user_id",
    "createdAt": "2026-12-21T10:00:00.000Z",
    "updatedAt": "2026-12-21T10:00:00.000Z"
  }
}
```

### 5.2 Get Document

Method: GET

Endpoint: /api/documents/:id

Purpose: Retrieve a document using its unique ID.

Successful response:

HTTP 200 – OK

```json
{
  "status": "success",
  "message": "Document retrieved successfully",
  "data": {
    "id": "document_id",
    "title": "My First Document",
    "content": {
      "type": "document",
      "children": []
    },
    "ownerId": "authenticated_user_id",
    "createdAt": "2026-12-21T10:00:00.000Z",
    "updatedAt": "2026-12-21T10:00:00.000Z"
  }
}
```

### 5.3 Update Document

Method: PUT

Endpoint: /api/documents/:id

Purpose: Update an existing document.

PUT will replace the document's title and content with the supplied values.

The ownerId and createdAt fields must remain unchanged. The updatedAt field must be refreshed by the database.

Request body:

```json
{
  "title": "Updated Document",
  "content": {
    "type": "document",
    "children": []
  }
}
```

Successful response:

HTTP 200 – OK

```json
{
  "status": "success",
  "message": "Document updated successfully",
  "data": {
    "id": "document_id",
    "title": "Updated Document",
    "content": {
      "type": "document",
      "children": []
    },
    "ownerId": "authenticated_user_id",
    "createdAt": "2026-12-21T10:00:00.000Z",
    "updatedAt": "2026-12-21T11:00:00.000Z"
  }
}
```

## 6. Validation and Error Handling

| Situation | HTTP Status |
|---|---|
| Missing or invalid title | 400 Bad Request |
| Invalid AST structure | 400 Bad Request |
| Missing authentication | 401 Unauthorized |
| User does not own document | 403 Forbidden |
| Document not found | 404 Not Found |
| Internal server/database error | 500 Internal Server Error |

All error responses should follow a consistent structure:

```json
{
  "status": "error",
  "message": "Description of the error"
}
```

## 7. Database Integration

The database module is responsible for:

1. Defining the Mongoose document schema.
2. Storing document title and AST content.
3. Storing the document owner ID.
4. Maintaining creation and update timestamps.
5. Supporting AST storage and retrieval.
6. Enforcing the agreed document data structure.

The AST validation logic should have one agreed implementation. The backend must use that validator before storing document content rather than creating separate, inconsistent validation rules.

## 8. Module Responsibilities

| Team Member | Responsibility |
|---|---|
| Irfan | Backend API, API contract and integration |
| Snigdha | AST structure, Mongoose schemas and AST validation |
| Gopika | Yjs and Socket.io real-time synchronization |
| Nandani | React editor UI and frontend API integration |

Responsibilities and integration points should be reviewed and agreed upon by the team.

## 9. Integration Rules

1. Frontend and backend must use the agreed endpoint definitions.
2. AST node names and property names must remain consistent.
3. Every block must have a unique ID within its document.
4. Document ownership must be checked by the backend once authentication is integrated.
5. Invalid AST data must not be stored.
6. The database must preserve document ownership and creation timestamps during updates.
7. Changes to shared structures must be communicated and reviewed by the team.
8. Agreed contract changes must be documented and versioned.
9. The real-time synchronization module must use a compatible document structure.

## 10. Related Project Tasks

- SD03 – Finalize API and AST integration structure.
- SD06 – Design AST JSON structure and node types.
- SD07 – Create Mongoose document and AST schemas.
- SD08 – Implement basic AST validation.
- SD12 – Create Document API.
- SD13 – Create Get Document API.
- SD14 – Create Update Document API.
- SD15 – Connect document APIs with MongoDB.

## 11. Finalization

This document is a proposed technical standard for SyncDoc.

All team members should review the API definitions, AST structure, database requirements, and integration responsibilities.

Any technical conflicts or suggested changes should be discussed by the team.

The contract will become the final project standard after team agreement.

---

Document: SD03 API and AST Integration Contract
Version: 1.1
Prepared by: Irfan – Team Lead
Status: Proposed for Team Review
