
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
