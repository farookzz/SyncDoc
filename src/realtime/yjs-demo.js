
const Y = require("yjs");

// Create a shared Yjs document
const doc = new Y.Doc();

// Create shared text inside the document
const sharedText = doc.getText("content");

// Add some text
sharedText.insert(0, "Hello, SyncDoc!");

// Display the document content
console.log("Document content:", sharedText.toString());

// Display the document state
console.log("Document state:", doc.toJSON());

// Clean up
doc.destroy();
