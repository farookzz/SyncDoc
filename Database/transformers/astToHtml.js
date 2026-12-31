const validateAST = require("../validators/astValidator");
const sanitizeHTML = require("../security/htmlSanitizer");

function escapeHTML(value) {
    return value.replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

function convertASTToHTML(ast) {
    const validation = validateAST(ast);

    if (!validation.valid) {
        throw new Error(`Invalid AST: ${validation.errors.join("; ")}`);
    }

    const html = ast.children.map(node => {
        const id = escapeHTML(node.id);
        const text = escapeHTML(node.text);

        if (node.type === "heading") {
            return `<h${node.level} data-block-id="${id}">${text}</h${node.level}>`;
        }

        if (node.type === "paragraph") {
            return `<p data-block-id="${id}">${text}</p>`;
        }

        if (node.type === "code") {
            const language = escapeHTML(node.language);

            return `<pre data-block-id="${id}"><code class="language-${language}">${text}</code></pre>`;
        }
    });

    const generatedHTML = `<div class="syncdoc-document">\n${html.join("\n")}\n</div>`;

    return sanitizeHTML(generatedHTML);
}

module.exports = convertASTToHTML;