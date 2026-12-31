
const mongoose = require("mongoose");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const Document = require("../models/Document");

test("should save and retrieve AST document from MongoDB", async () => {
    await mongoose.connect("mongodb://127.0.0.1:27017/syncdoc_sd21_test");

    let savedDocument;

    try {
        const ast = {
            type: "document",
            children: [
                {
                    id: "h1",
                    type: "heading",
                    level: 1,
                    text: "SD21 Test Document"
                },
                {
                    id: "p1",
                    type: "paragraph",
                    text: "Testing AST storage and retrieval."
                },
                {
                    id: "c1",
                    type: "code",
                    language: "javascript",
                    text: "console.log(1);"
                }
            ]
        };

        savedDocument = await Document.create({
            title: "SD21 Persistence Test",
            ownerId: "sd21-test-user",
            content: ast
        });

        const retrievedDocument = await Document.findById(
            savedDocument._id
        ).lean();

        assert.ok(retrievedDocument);
        assert.deepEqual(retrievedDocument.content, ast);
    } finally {
        if (savedDocument) {
            await Document.deleteOne({ _id: savedDocument._id });
        }

        await mongoose.disconnect();
    }
});
