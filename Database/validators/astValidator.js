const NODE_TYPES = ["heading", "paragraph", "code"];

function validateAST(ast) {
    const errors = [];

    if (!ast || typeof ast !== "object" || Array.isArray(ast)) {
        return { valid: false, errors: ["AST must be an object"] };
    }

    if (ast.type !== "document") {
        errors.push("Root type must be document");
    }

    if (!Array.isArray(ast.children)) {
        errors.push("Document children must be an array");
        return { valid: false, errors };
    }

    const ids = new Set();

    function validateChildren(nodes, index = 0) {
        if (index >= nodes.length) {
            return;
        }

        const node = nodes[index];
        const position = `Node ${index + 1}`;

        if (!node || typeof node !== "object" || Array.isArray(node)) {
            errors.push(`${position} must be an object`);
            return validateChildren(nodes, index + 1);
        }

        if (!NODE_TYPES.includes(node.type)) {
            errors.push(`${position} has an unsupported node type`);
            return validateChildren(nodes, index + 1);
        }

        if (typeof node.id !== "string" || node.id.trim() === "") {
            errors.push(`${position} must have a valid id`);
        } else if (ids.has(node.id)) {
            errors.push(`${position} has a duplicate id`);
        } else {
            ids.add(node.id);
        }

        if (typeof node.text !== "string") {
            errors.push(`${position} text must be a string`);
        }

        if (node.type === "heading") {
            if (!Number.isInteger(node.level) || node.level < 1 || node.level > 6) {
                errors.push(`${position} heading level must be an integer between 1 and 6`);
            }
        }

        if (node.type === "code") {
            if (typeof node.language !== "string" || node.language.trim() === "") {
                errors.push(`${position} code language must not be empty`);
            }
        }

        if ("children" in node) {
            errors.push(`${position} cannot contain child nodes`);
        }

        return validateChildren(nodes, index + 1);
    }

    validateChildren(ast.children);

    return {
        valid: errors.length === 0,
        errors
    };
}

module.exports = validateAST;
