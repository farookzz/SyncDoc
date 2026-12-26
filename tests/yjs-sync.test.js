
const test = require("node:test");
const assert = require("node:assert/strict");
const Y = require("yjs");

test("should synchronize initial document content", () => {
  const userA = new Y.Doc();
  const userB = new Y.Doc();

  try {
    const textA = userA.getText("content");
    const textB = userB.getText("content");

    textA.insert(0, "Hello SyncDoc");

    const update = Y.encodeStateAsUpdate(userA);
    Y.applyUpdate(userB, update);

    assert.equal(textB.toString(), "Hello SyncDoc");
  } finally {
    userA.destroy();
    userB.destroy();
  }
});

test("should merge concurrent edits from two users", () => {
  const userA = new Y.Doc();
  const userB = new Y.Doc();

  try {
    const textA = userA.getText("content");
    const textB = userB.getText("content");

    textA.insert(0, "Hello");

    // Synchronize initial content
    Y.applyUpdate(userB, Y.encodeStateAsUpdate(userA));

    // Save state vectors before concurrent edits
    const stateA = Y.encodeStateVector(userA);
    const stateB = Y.encodeStateVector(userB);

    // Both users edit independently
    textA.insert(textA.length, " User A");
    textB.insert(textB.length, " User B");

    // Exchange only the missing updates
    const updateA = Y.encodeStateAsUpdate(userA, stateB);
    const updateB = Y.encodeStateAsUpdate(userB, stateA);

    Y.applyUpdate(userA, updateB);
    Y.applyUpdate(userB, updateA);

    assert.equal(textA.toString(), textB.toString());
    assert.ok(textA.toString().includes("User A"));
    assert.ok(textA.toString().includes("User B"));
  } finally {
    userA.destroy();
    userB.destroy();
  }
});

test("should not duplicate content when the same update is applied twice", () => {
  const source = new Y.Doc();
  const target = new Y.Doc();

  try {
    source.getText("content").insert(0, "Hello SyncDoc");

    const update = Y.encodeStateAsUpdate(source);

    Y.applyUpdate(target, update);
    Y.applyUpdate(target, update);

    assert.equal(
      target.getText("content").toString(),
      "Hello SyncDoc"
    );
  } finally {
    source.destroy();
    target.destroy();
  }
});
test("should preserve concurrent edits when updates are applied repeatedly in different orders", () => {
  const userA = new Y.Doc();
  const userB = new Y.Doc();
  const replica1 = new Y.Doc();
  const replica2 = new Y.Doc();

  try {
    const textA = userA.getText("content");
    const textB = userB.getText("content");

    // Both users edit independently.
    textA.insert(0, "Edit A");
    textB.insert(0, "Edit B");

    const updateA = Y.encodeStateAsUpdate(userA);
    const updateB = Y.encodeStateAsUpdate(userB);

    // Apply updates in opposite orders and repeat them.
    Y.applyUpdate(replica1, updateA);
    Y.applyUpdate(replica1, updateB);
    Y.applyUpdate(replica1, updateA);

    Y.applyUpdate(replica2, updateB);
    Y.applyUpdate(replica2, updateA);
    Y.applyUpdate(replica2, updateB);

    const result1 = replica1.getText("content").toString();
    const result2 = replica2.getText("content").toString();

    // Both replicas must converge without duplicate edits.
    assert.equal(result1, result2);
    assert.ok(
      result1 === "Edit AEdit B" ||
      result1 === "Edit BEdit A"
    );
  } finally {
    userA.destroy();
    userB.destroy();
    replica1.destroy();
    replica2.destroy();
  }
});