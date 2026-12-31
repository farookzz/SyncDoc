
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const validateAST = require("../validators/astValidator");

const samplesDirectory = path.join(__dirname, "..", "samples");

const samples = [
    { file: "valid-basic.json", expected: true },
    { file: "valid-empty.json", expected: true },
    { file: "invalid-root.json", expected: false },
    { file: "invalid-heading.json", expected: false },
    { file: "invalid-duplicate-id.json", expected: false },
    { file: "invalid-nested-children.json", expected: false }
];

for (const sample of samples) {
    test(`validates ${sample.file}`, () => {
        const filePath = path.join(samplesDirectory, sample.file);
        const ast = JSON.parse(fs.readFileSync(filePath, "utf8"));
        const result = validateAST(ast);

        assert.equal(result.valid, sample.expected);
    });
}
