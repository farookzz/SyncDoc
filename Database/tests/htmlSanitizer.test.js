const test = require("node:test");
const assert = require("node:assert/strict");
const sanitizeHTML = require("../security/htmlSanitizer");

test("removes script tags", () => {
    const result = sanitizeHTML("<p>Safe text</p><script>alert('XSS')</script>");

    assert.match(result, /Safe text/);
    assert.doesNotMatch(result, /<script/i);
});

test("removes inline event handlers", () => {
    const result = sanitizeHTML(
        '<p onclick="alert(1)" onmouseover="alert(2)">Safe text</p>'
    );

    assert.match(result, /Safe text/);
    assert.doesNotMatch(result, /onclick/i);
    assert.doesNotMatch(result, /onmouseover/i);
});

test("removes unsafe image elements", () => {
    const result = sanitizeHTML(
        '<p>Safe text</p><img src="x" onerror="alert(1)">'
    );

    assert.match(result, /Safe text/);
    assert.doesNotMatch(result, /<img/i);
    assert.doesNotMatch(result, /onerror/i);
});

test("preserves allowed HTML elements", () => {
    const result = sanitizeHTML(
        '<div class="syncdoc-document"><h1>Title</h1><p>Content</p></div>'
    );

    assert.match(result, /<h1>Title<\/h1>/);
    assert.match(result, /<p>Content<\/p>/);
});

test("rejects non-string HTML input", () => {
    assert.throws(() => sanitizeHTML(123), TypeError);
});