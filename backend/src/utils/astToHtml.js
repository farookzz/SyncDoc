
const escapeHtml = (value) => {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const astToHtml = (ast, title) => {
  const documentTitle = escapeHtml(title);

  const body = ast.children
    .map((node) => {
      const text = escapeHtml(node.text);

      switch (node.type) {
        case "heading":
          return `<h${node.level}>${text}</h${node.level}>`;

        case "paragraph":
          return `<p>${text}</p>`;

        case "code":
          return `<pre><code class="language-${escapeHtml(
            node.language
          )}">${text}</code></pre>`;

        default:
          throw new Error(`Unsupported AST node type: ${node.type}`);
      }
    })
    .join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${documentTitle}</title>
</head>
<body>
  <main>
    <h1>${documentTitle}</h1>
    ${body}
  </main>
</body>
</html>`;
};

module.exports = astToHtml;
