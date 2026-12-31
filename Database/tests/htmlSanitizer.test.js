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
test("removes SVG-based XSS payloads", () => {
    const result = sanitizeHTML(
        '<svg onload="alert(1)"><script>alert(2)</script></svg>'
    );

    assert.doesNotMatch(result, /<svg/i);
    assert.doesNotMatch(result, /<script/i);
    assert.doesNotMatch(result, /onload/i);
});

test("removes iframe injection", () => {
    const result = sanitizeHTML(
        '<p>Safe content</p><iframe src="javascript:alert(1)"></iframe>'
    );

    assert.match(result, /Safe content/);
    assert.doesNotMatch(result, /<iframe/i);
});

test("removes style-based HTML injection", () => {
    const result = sanitizeHTML(
        '<p style="background-image:url(javascript:alert(1))">Safe content</p>'
    );

    assert.match(result, /Safe content/);
    assert.doesNotMatch(result, /style=/i);
});

test("removes encoded script injection", () => {
    const result = sanitizeHTML(
        '&lt;script&gt;alert(1)&lt;/script&gt;'
    );

    assert.doesNotMatch(result, /<script/i);
});