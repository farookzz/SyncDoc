
const Y = require("yjs");

class SharedDocumentManager {
  constructor() {
    this.documents = new Map();
  }

  // Create a new shared document
  createDocument(documentId) {
    if (!documentId || typeof documentId !== "string") {
      throw new Error("A valid document ID is required");
    }

    if (this.documents.has(documentId)) {
      throw new Error("Document already exists");
    }

    const doc = new Y.Doc();

    this.documents.set(documentId, doc);

    return doc;
  }

  // Retrieve an existing document
  getDocument(documentId) {
    return this.documents.get(documentId) || null;
  }

  // Get all document IDs
  getDocumentIds() {
    return Array.from(this.documents.keys());
  }

  // Delete a document
  deleteDocument(documentId) {
    const doc = this.documents.get(documentId);

    if (!doc) {
      return false;
    }

    doc.destroy();
    this.documents.delete(documentId);

    return true;
  }
}

module.exports = SharedDocumentManager;
