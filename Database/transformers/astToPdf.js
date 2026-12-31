const PDFDocument = require("pdfkit");
const fs = require("node:fs");
const validateAST = require("../validators/astValidator");

function exportASTToPDF(ast, outputPath) {
    const validation = validateAST(ast);

    if (!validation.valid) {
        return Promise.reject(
            new Error(`Invalid AST: ${validation.errors.join("; ")}`)
        );
    }

    if (typeof outputPath !== "string" || outputPath.trim() === "") {
        return Promise.reject(new Error("A valid output path is required"));
    }

    return new Promise((resolve, reject) => {
        const pdf = new PDFDocument({ margin: 50 });
        const output = fs.createWriteStream(outputPath);

        output.on("finish", () => resolve(outputPath));
        output.on("error", reject);
        pdf.on("error", reject);

        pdf.pipe(output);

        for (const node of ast.children) {
            if (node.type === "heading") {
                const fontSize = 20 - (node.level - 1) * 2;

                pdf.moveDown(0.5);
                pdf.font("Helvetica-Bold").fontSize(fontSize).text(node.text);
                pdf.moveDown(0.3);
            } else if (node.type === "paragraph") {
                pdf.font("Helvetica").fontSize(12).text(node.text);
                pdf.moveDown(0.5);
            } else if (node.type === "code") {
                pdf.font("Courier").fontSize(10).text(`[${node.language}]`);
                pdf.text(node.text, { indent: 12 });
                pdf.moveDown(0.5);
            }
        }

        pdf.end();
    });
}

module.exports = exportASTToPDF;