# SyncDoc – System Architecture

**Project:** Collaborative Document Engine with AST Conflict Resolution  
**Status:** Initial Team Lead Proposal  
**Version:** 1.0

## 1. Project Overview

SyncDoc is a collaborative document editor that allows multiple users to edit structured documents simultaneously.

It uses an Abstract Syntax Tree (AST) to represent document blocks and Yjs CRDT to manage concurrent changes and synchronization.

The main objective is to prevent destructive overwrites and preserve users' changes during collaborative editing.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Real-time communication | Socket.io |
| Conflict resolution | Yjs CRDT |
| HTML sanitization | DOMPurify |
| Export | HTML / PDF |

## 3. System Modules

### 3.1 Frontend – Editor UI
- Display document browser and editor.
- Render heading, paragraph and code blocks.
- Connect to backend APIs.
- Display live changes, cursors and user presence.

### 3.2 Backend – API Integration
- Provide document CRUD APIs.
- Connect frontend APIs with MongoDB.
- Integrate document persistence and synchronization.
- Coordinate export and integration workflows.

### 3.3 Database – AST
- Store structured document data.
- Define Mongoose schemas for document nodes.
- Validate nested AST structures recursively.
- Support AST-to-HTML transformation.

### 3.4 Real-Time Synchronization
- Use Yjs for collaborative document state.
- Use Socket.io for real-time communication.
- Manage document rooms and update propagation.
- Support user presence and editing indicators.

### 3.5 Transformation Pipeline
- Convert AST structures into HTML.
- Sanitize generated HTML using DOMPurify.
- Support HTML and PDF export.

## 4. High-Level Architecture Flow

1. React frontend sends document requests to Express APIs.
2. Express communicates with MongoDB for document storage and retrieval.
3. Users connect to the same document collaboration session.
4. Yjs manages concurrent document changes.
5. Socket.io transports synchronization updates.
6. The editor renders the updated document blocks.
7. The transformation pipeline handles HTML/PDF export.

## 5. Team Ownership

| Member | Responsibility |
|---|---|
| Irfan | Team Lead and Backend Integration |
| Gopika | Real-Time Synchronization |
| Snigdha | Database, AST and Transformation |
| Nandani | Frontend and Editor UI |

## 6. Architecture Decisions

- All modules must follow shared technical contracts.
- Common data structures and event formats must remain consistent.
- Shared contract changes must be reviewed before implementation.
- Developers work on separate feature branches.
- Changes are submitted through Pull Requests.
- Team Lead reviews and approves integration changes.

## 7. Pending Shared Contracts

- DC-01: AST structure
- DC-02: Yjs persistence strategy
- DC-03: REST API contract
- DC-04: Socket.io event contract
- DC-05: Presence and awareness structure
- DC-06: Export contract
- DC-07: Security and sanitization
- DC-08: Git workflow

