
const test = require("node:test");
const assert = require("node:assert/strict");
const validateAST = require("../validators/astValidator");

test("accepts a valid AST containing all supported node types", () => {
    const ast = {
        type: "document",
        children: [
            { id: "h1", type: "heading", level: 1, text: "SyncDoc" },
            { id: "p1", type: "paragraph", text: "Test paragraph" },
            { id: "c1", type: "code", language: "javascript", text: "console.log(1)" }
        ]
    };

    assert.equal(validateAST(ast).valid, true);
});

test("rejects a non-object root", () => {
    assert.equal(validateAST(null).valid, false);
});

test("rejects an incorrect root type", () => {
    assert.equal(validateAST({ type: "paragraph", children: [] }).valid, false);
});

test("rejects missing children array", () => {
    assert.equal(validateAST({ type: "document" }).valid, false);
});

test("accepts an empty children array", () => {
    assert.equal(validateAST({ type: "document", children: [] }).valid, true);
});

test("rejects unsupported node types", () => {
    const ast = {
        type: "document",
        children: [{ id: "x1", type: "image", text: "Image" }]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects invalid heading levels", () => {
    const ast = {
        type: "document",
        children: [{ id: "h1", type: "heading", level: 7, text: "Heading" }]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects non-string paragraph text", () => {
    const ast = {
        type: "document",
        children: [{ id: "p1", type: "paragraph", text: 123 }]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects empty code language", () => {
    const ast = {
        type: "document",
        children: [{ id: "c1", type: "code", language: " ", text: "code" }]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects duplicate node IDs", () => {
    const ast = {
        type: "document",
        children: [
            { id: "p1", type: "paragraph", text: "First" },
            { id: "p1", type: "paragraph", text: "Second" }
        ]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects nested children inside leaf nodes", () => {
    const ast = {
        type: "document",
        children: [
            { id: "p1", type: "paragraph", text: "Parent", children: [] }
        ]
    };

    assert.equal(validateAST(ast).valid, false);
});
test("rejects array as a child node", () => {
    const ast = {
        type: "document",
        children: [[{ id: "p1", type: "paragraph", text: "Invalid" }]]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects null child nodes", () => {
    const ast = {
        type: "document",
        children: [null]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects missing node IDs", () => {
    const ast = {
        type: "document",
        children: [{ type: "paragraph", text: "Missing ID" }]
    };

    assert.equal(validateAST(ast).valid, false);
});

test("rejects non-integer heading levels", () => {
    const ast = {
        type: "document",
        children: [{ id: "h1", type: "heading", level: 2.5, text: "Invalid" }]
    };

    assert.equal(validateAST(ast).valid, false);
});
