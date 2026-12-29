const mongoose = require("mongoose");
const Y = require("yjs");
const DocumentSyncState = require("../../Database/models/DocumentSyncState");

function validateDocumentId(documentId) {
  if (
    typeof documentId !== "string" ||
    !mongoose.Types.ObjectId.isValid(documentId)
  ) {
    throw new Error("Invalid MongoDB document ID");
  }
}

async function saveDocumentState(documentId, ydoc) {
  validateDocumentId(documentId);

  if (!(ydoc instanceof Y.Doc)) {
    throw new Error("Valid Yjs document is required");
  }

  const objectId = new mongoose.Types.ObjectId(documentId);
  const encodedState = Buffer.from(Y.encodeStateAsUpdate(ydoc));

  await DocumentSyncState.findOneAndUpdate(
    { documentId: objectId },
    { $set: { state: encodedState } },
    { upsert: true, new: true, runValidators: true }
  );
}

async function restoreDocumentState(documentId, ydoc) {
  validateDocumentId(documentId);

  if (!(ydoc instanceof Y.Doc)) {
    throw new Error("Valid Yjs document is required");
  }

  const objectId = new mongoose.Types.ObjectId(documentId);
  const savedState = await DocumentSyncState.findOne({
    documentId: objectId,
  });

  if (!savedState) {
    return false;
  }

  Y.applyUpdate(ydoc, new Uint8Array(savedState.state));

  return true;
}

module.exports = {
  saveDocumentState,
  restoreDocumentState,
};