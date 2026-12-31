const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const exportASTToPDF = require("../transformers/astToPdf");

test("exports a valid AST to PDF", async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "syncdoc-pdf-"));
    const outputPath = path.join(directory, "document.pdf");

    const ast = {
        type: "document",
        children: [
            {
                id: "heading-1",
                type: "heading",
                level: 1,
                text: "SyncDoc PDF Export"
            },
            {
                id: "paragraph-1",
                type: "paragraph",
                text: "Testing PDF generation."
            },
            {
                id: "code-1",
                type: "code",
                language: "javascript",
                text: "console.log('Hello SyncDoc');"
            }
        ]
    };

    try {
        await exportASTToPDF(ast, outputPath);

        const pdf = await fs.readFile(outputPath);

        assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
        assert.ok(pdf.length > 100);
    } finally {
        await fs.rm(directory, { recursive: true, force: true });
    }
});

test("exports an empty AST to PDF", async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "syncdoc-pdf-"));
    const outputPath = path.join(directory, "empty.pdf");

    const ast = {
        type: "document",
        children: []
    };

    try {
        await exportASTToPDF(ast, outputPath);

        const pdf = await fs.readFile(outputPath);

        assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    } finally {
        await fs.rm(directory, { recursive: true, force: true });
    }
});

test("rejects an invalid AST", async () => {
    const ast = {
        type: "document",
        children: [
            {
                id: "heading-1",
                type: "heading",
                level: 9,
                text: "Invalid heading"
            }
        ]
    };

    await assert.rejects(
        exportASTToPDF(ast, "invalid.pdf"),
        /Invalid AST/
    );
});

test("rejects a missing output path", async () => {
    const ast = {
        type: "document",
        children: []
    };

    await assert.rejects(
        exportASTToPDF(ast, ""),
        /A valid output path is required/
    );
});
test("rejects an output path with a nonexistent directory", async () => {
    const ast = {
        type: "document",
        children: []
    };

    const outputPath = path.join(
        os.tmpdir(),
        "syncdoc-missing-directory",
        "document.pdf"
    );

    await assert.rejects(
        exportASTToPDF(ast, outputPath)
    );
});
