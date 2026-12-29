
const { test } = require("node:test");
const assert = require("node:assert/strict");
const Y = require("yjs");
const mongoose = require("mongoose");

const DocumentSyncState = require("../Database/models/DocumentSyncState");
const persistence = require("../src/realtime/yjs-persistence");

const documentId = new mongoose.Types.ObjectId().toString();

let savedStates = new Map();

test.beforeEach(() => {
  savedStates = new Map();

  DocumentSyncState.findOneAndUpdate = async (
    filter,
    update
  ) => {
    savedStates.set(
      filter.documentId.toString(),
      Buffer.from(update.$set.state)
    );

    return {};
  };

  DocumentSyncState.findOne = async (filter) => {
    const state = savedStates.get(
      filter.documentId.toString()
    );

    return state ? { state } : null;
  };
});

test("save and restore Yjs document state", async () => {
  const originalDoc = new Y.Doc();
  const text = originalDoc.getText("content");

  text.insert(0, "SyncDoc persistence test");

  await persistence.saveDocumentState(documentId, originalDoc);

  const restoredDoc = new Y.Doc();

  const restored = await persistence.restoreDocumentState(
    documentId,
    restoredDoc
  );

  assert.equal(restored, true);
  assert.equal(
    restoredDoc.getText("content").toString(),
    "SyncDoc persistence test"
  );

  originalDoc.destroy();
  restoredDoc.destroy();
});

test("return false when no saved state exists", async () => {
  const doc = new Y.Doc();

  const restored = await persistence.restoreDocumentState(
    documentId,
    doc
  );

  assert.equal(restored, false);

  doc.destroy();
});

test("reject invalid document ID", async () => {
  const doc = new Y.Doc();

  await assert.rejects(
    persistence.saveDocumentState("invalid-id", doc),
    /Invalid MongoDB document ID/
  );

  await assert.rejects(
    persistence.restoreDocumentState("invalid-id", doc),
    /Invalid MongoDB document ID/
  );

  doc.destroy();
});

test("reject invalid Yjs document instance", async () => {
  await assert.rejects(
    persistence.saveDocumentState(documentId, {}),
    /Valid Yjs document is required/
  );

  await assert.rejects(
    persistence.restoreDocumentState(documentId, {}),
    /Valid Yjs document is required/
  );
});

test("preserve updates across multiple saves", async () => {
  const doc = new Y.Doc();
  const text = doc.getText("content");

  text.insert(0, "First");

  await persistence.saveDocumentState(documentId, doc);

  text.insert(5, " update");

  await persistence.saveDocumentState(documentId, doc);

  const restoredDoc = new Y.Doc();

  await persistence.restoreDocumentState(
    documentId,
    restoredDoc
  );

  assert.equal(
    restoredDoc.getText("content").toString(),
    "First update"
  );

  doc.destroy();
  restoredDoc.destroy();
});
