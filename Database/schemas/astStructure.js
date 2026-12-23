
const NODE_TYPES = {
    DOCUMENT: "document",
    HEADING: "heading",
    PARAGRAPH: "paragraph",
    CODE: "code"
};

const AST_STRUCTURE = {
    document: {
        type: "document",
        children: []
    },
    heading: {
        id: "string",
        type: "heading",
        level: "number (1-6)",
        text: "string"
    },
    paragraph: {
        id: "string",
        type: "paragraph",
        text: "string"
    },
    code: {
        id: "string",
        type: "code",
        language: "string",
        text: "string"
    }
};

module.exports = {
    NODE_TYPES,
    AST_STRUCTURE
};
