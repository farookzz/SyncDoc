const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const convertASTToHTML = require("../transformers/astToHtml");
const exportASTToPDF = require("../transformers/astToPdf");

test("HTML and PDF exports use the same AST content", async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "syncdoc-export-"));
    const outputPath = path.join(directory, "document.pdf");

    const ast = {
        type: "document",
        children: [
            {
                id: "heading-1",
                type: "heading",
                level: 1,
                text: "SyncDoc Export Test"
            },
            {
                id: "paragraph-1",
                type: "paragraph",
                text: "This content should appear in both exports."
            },
            {
                id: "code-1",
                type: "code",
                language: "javascript",
                text: "console.log('SyncDoc');"
            }
        ]
    };

    try {
        const html = convertASTToHTML(ast);
        await exportASTToPDF(ast, outputPath);

        const pdf = await fs.readFile(outputPath);

        assert.ok(html.includes("SyncDoc Export Test"));
        assert.ok(html.includes("This content should appear in both exports."));
        assert.ok(html.includes("console.log"));
        assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
        assert.ok(pdf.length > 100);
    } finally {
        await fs.rm(directory, { recursive: true, force: true });
    }
});

test("export operations do not modify the original AST", async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), "syncdoc-export-"));
    const outputPath = path.join(directory, "document.pdf");

    const ast = {
        type: "document",
        children: [
            {
                id: "heading-1",
                type: "heading",
                level: 2,
                text: "Original AST"
            },
            {
                id: "paragraph-1",
                type: "paragraph",
                text: "Original paragraph"
            }
        ]
    };

    const originalAST = structuredClone(ast);

    try {
        convertASTToHTML(ast);
        await exportASTToPDF(ast, outputPath);

        assert.deepEqual(ast, originalAST);
    } finally {
        await fs.rm(directory, { recursive: true, force: true });
    }
});

test("both exporters reject invalid AST input", async () => {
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

    assert.throws(
        () => convertASTToHTML(ast),
        /Invalid AST/
    );

    await assert.rejects(
        exportASTToPDF(ast, "invalid.pdf"),
        /Invalid AST/
    );
});