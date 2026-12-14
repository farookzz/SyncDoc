
const Y = require("yjs");

// Create two independent documents
const userA = new Y.Doc();
const userB = new Y.Doc();

// Create shared text in both documents
const textA = userA.getText("content");
const textB = userB.getText("content");

// User A creates the initial content
textA.insert(0, "Hello");

// Synchronize the initial content with User B
const initialUpdate = Y.encodeStateAsUpdate(userA);
Y.applyUpdate(userB, initialUpdate);

console.log("Initial content:", textA.toString());
console.log("User B received:", textB.toString());

// Both users start editing independently
textA.insert(textA.length, " User A");
textB.insert(textB.length, " User B");

// Capture each user's changes
const updateA = Y.encodeStateAsUpdate(
  userA,
  Y.encodeStateVector(userB)
);

const updateB = Y.encodeStateAsUpdate(
  userB,
  Y.encodeStateVector(userA)
);

// Exchange updates
Y.applyUpdate(userA, updateB);
Y.applyUpdate(userB, updateA);

// Display merged results
console.log("User A sees:", textA.toString());
console.log("User B sees:", textB.toString());

console.log(
  "Both documents match:",
  textA.toString() === textB.toString()
);

// Clean up
userA.destroy();
userB.destroy();
