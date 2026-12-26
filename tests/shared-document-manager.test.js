
const { test } = require("node:test");
const assert = require("node:assert");
const SharedDocumentManager = require("../src/realtime/shared-document-manager");

test("should create a shared document", () => {
  const manager = new SharedDocumentManager();

  const doc = manager.createDocument("doc-1");

  assert.ok(doc);
  assert.strictEqual(manager.getDocument("doc-1"), doc);

  manager.deleteDocument("doc-1");
});

test("should keep multiple documents independent", () => {
  const manager = new SharedDocumentManager();

  const doc1 = manager.createDocument("doc-1");
  const doc2 = manager.createDocument("doc-2");

  doc1.getText("content").insert(0, "Document One");
  doc2.getText("content").insert(0, "Document Two");

  assert.strictEqual(
    doc1.getText("content").toString(),
    "Document One"
  );

  assert.strictEqual(
    doc2.getText("content").toString(),
    "Document Two"
  );

  manager.deleteDocument("doc-1");
  manager.deleteDocument("doc-2");
});

test("should reject duplicate document IDs", () => {
  const manager = new SharedDocumentManager();

  manager.createDocument("doc-1");

  assert.throws(
    () => manager.createDocument("doc-1"),
    /Document already exists/
  );

  manager.deleteDocument("doc-1");
});

test("should list all document IDs", () => {
  const manager = new SharedDocumentManager();

  manager.createDocument("doc-1");
  manager.createDocument("doc-2");

  assert.deepStrictEqual(
    manager.getDocumentIds(),
    ["doc-1", "doc-2"]
  );

  manager.deleteDocument("doc-1");
  manager.deleteDocument("doc-2");
});

test("should delete a document", () => {
  const manager = new SharedDocumentManager();

  manager.createDocument("doc-1");

  assert.strictEqual(manager.deleteDocument("doc-1"), true);
  assert.strictEqual(manager.getDocument("doc-1"), null);
  assert.strictEqual(manager.deleteDocument("doc-1"), false);
});

test("should reject invalid document IDs", () => {
  const manager = new SharedDocumentManager();

  assert.throws(
    () => manager.createDocument(""),
    /A valid document ID is required/
  );

  assert.throws(
    () => manager.createDocument(null),
    /A valid document ID is required/
  );
});
