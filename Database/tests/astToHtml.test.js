
const test = require("node:test");
const assert = require("node:assert/strict");
const convertASTToHTML = require("../transformers/astToHtml");

test("converts heading nodes correctly", () => {
    const ast = {
        type: "document",
        children: [
            {
                id: "h1",
                type: "heading",
                level: 1,
                text: "Welcome"
            }
        ]
    };

    const html = convertASTToHTML(ast);

    assert.match(html, /<h1 data-block-id="h1">Welcome<\/h1>/);
});

test("converts all heading levels", () => {
    const ast = {
        type: "document",
        children: [1, 2, 3, 4, 5, 6].map(level => ({
            id: `heading-${level}`,
            type: "heading",
            level,
            text: `Heading ${level}`
        }))
    };

    const html = convertASTToHTML(ast);

    for (let level = 1; level <= 6; level++) {
        assert.match(html, new RegExp(`<h${level} `));
    }
});

test("converts paragraph nodes correctly", () => {
    const ast = {
        type: "document",
        children: [
            {
                id: "p1",
                type: "paragraph",
                text: "Sample paragraph"
            }
        ]
    };

    const html = convertASTToHTML(ast);

    assert.match(html, /<p data-block-id="p1">Sample paragraph<\/p>/);
});

test("converts code nodes with language class", () => {
    const ast = {
        type: "document",
        children: [
            {
                id: "c1",
                type: "code",
                language: "javascript",
                text: "console.log('Hello');"
            }
        ]
    };

    const html = convertASTToHTML(ast);

    assert.match(html, /class="language-javascript"/);
    assert.match(html, /console\.log\('Hello'\);/);
});

test("escapes HTML special characters", () => {
    const ast = {
        type: "document",
        children: [
            {
                id: "p1",
                type: "paragraph",
                text: "<script>alert('XSS')</script> & \"test\""
            }
        ]
    };

    const html = convertASTToHTML(ast);

    assert.doesNotMatch(html, /<script>/);
    assert.match(html, /&lt;script&gt;/);
    assert.match(html, /&amp;/);
    assert.match(html, /"test"/);
});

test("converts an empty document", () => {
    const ast = {
        type: "document",
        children: []
    };

    const html = convertASTToHTML(ast);

    assert.equal(
        html,
        '<div class="syncdoc-document">\n\n</div>'
    );
});

test("rejects invalid AST input", () => {
    const ast = {
        type: "document",
        children: [
            {
                id: "h1",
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
});
test("escapes script payloads in AST text", () => {
    const ast = {
        type: "document",
        children: [
            {
                id: "p1",
                type: "paragraph",
                text: '<script>alert("XSS")</script>'
            }
        ]
    };

    const html = convertASTToHTML(ast);

    assert.doesNotMatch(html, /<script/i);
    assert.match(html, /&lt;script&gt;/);
});
