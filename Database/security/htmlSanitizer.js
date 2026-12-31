const createDOMPurify = require("dompurify");
const { JSDOM } = require("jsdom");

const window = new JSDOM("").window;
const DOMPurify = createDOMPurify(window);

function sanitizeHTML(html) {
    if (typeof html !== "string") {
        throw new TypeError("HTML input must be a string");
    }

    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
            "div",
            "h1",
            "h2",
            "h3",
            "h4",
            "h5",
            "h6",
            "p",
            "pre",
            "code",
            "span",
            "strong",
            "em",
            "b",
            "i",
            "ul",
            "ol",
            "li",
            "blockquote",
            "br"
        ],
        ALLOWED_ATTR: [
            "class",
            "data-block-id"
        ],
        ALLOW_DATA_ATTR: false
    });
}

module.exports = sanitizeHTML;