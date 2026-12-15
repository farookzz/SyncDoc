# SyncDoc – System Architecture

**Project:** Collaborative Document Engine with AST Conflict Resolution  
**Status:** Team Lead Proposal – Pending Team Review  
**Version:** 1.1

## 1. Project Overview

SyncDoc is a collaborative document editor that allows multiple users to edit structured documents simultaneously.

The document is represented using an Abstract Syntax Tree (AST), which organizes content into blocks such as headings, paragraphs, and code blocks.

Yjs CRDT manages concurrent editing changes, while Socket.io transports synchronization updates between connected users.

The goal is to prevent destructive overwrites and preserve each user's changes during collaborative editing.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Real-time communication | Socket.io |
| Conflict-free synchronization | Yjs CRDT |
| HTML sanitization | DOMPurify |
| Export | HTML / PDF |

## 3. System Modules

### 3.1 Frontend – Editor UI
- Display document browser and editor.
- Render heading, paragraph, and code blocks.
- Connect to backend document APIs.
- Display live changes, cursors, and user presence.
- Update affected document blocks when changes arrive.

### 3.2 Backend – API Integration
- Provide document create, retrieve, update, and list APIs.
- Connect frontend requests with MongoDB.
- Integrate document persistence and real-time synchronization.
- Coordinate export and integration workflows.

### 3.3 Database – AST
- Store structured document data.
- Define Mongoose schemas for document nodes.
- Validate nested AST structures recursively.
- Support AST-to-HTML transformation.

### 3.4 Real-Time Synchronization
- Use Yjs to maintain collaborative document state.
- Use Socket.io to transport synchronization updates.
- Manage document rooms and update propagation.
- Support user presence and editing indicators.
- Handle simultaneous editing without losing changes.

### 3.5 Transformation Pipeline
- Convert AST structures into HTML.
- Sanitize generated HTML using DOMPurify.
- Support HTML and PDF export.
- Prevent unsafe HTML content from being included in exported output.

## 4. High-Level Architecture Flow

1. A user opens the React frontend.
2. The frontend requests a document through the Express API.
3. The backend retrieves the document from MongoDB.
4. The editor displays the document as structured blocks.
5. Users join the same real-time collaboration session.
6. Yjs manages concurrent document changes.
7. Socket.io transports updates between connected clients.
8. Each client's editor renders the updated document state.
9. The backend persists document data according to the agreed persistence strategy.
10. The transformation pipeline handles HTML/PDF export.

## 5. Team Ownership

| Member | Responsibility |
|---|---|
| Irfan | Team Lead and Backend Integration |
| Gopika | Real-Time Synchronization |
| Snigdha | Database, AST and Transformation |
| Nandani | Frontend and Editor UI |

## 6. Architecture Decisions

- AST represents the structure of document content.
- Yjs manages concurrent editing and synchronization.
- Socket.io provides real-time communication between clients.
- MongoDB stores document data and persistence information.
- All modules must follow agreed shared technical contracts.
- Shared structures and event formats must be reviewed before implementation.
- Developers work on separate feature branches.
- Changes are submitted through Pull Requests.
- Team Lead reviews and approves integration changes.

## 7. Pending Shared Contracts

| Contract | Area | Decision Needed |
|---|---|---|
| DC-01 | AST | Node structure, unique ID, node types and nesting rules |
| DC-02 | Persistence | How Yjs updates and snapshots map to MongoDB |
| DC-03 | REST API | Document API paths and request/response formats |
| DC-04 | Realtime | Socket.io event names, payloads and room handling |
| DC-05 | Presence | User identity, display name, color and cursor information |
| DC-06 | Export | AST-to-HTML rules and PDF generation approach |
| DC-07 | Security | Sanitization process and allowed HTML policy |
| DC-08 | Git Workflow | Branch naming, PR review and merge strategy |

