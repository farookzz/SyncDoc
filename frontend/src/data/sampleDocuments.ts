import type { AstRoot } from "../types/ast";
const projectProposal: AstRoot = {
  type: "document",
  children: [
    { id: "block-001", type: "heading", level: 1, text: "Project Proposal" },
    {
      id: "block-002",
      type: "paragraph",
      text: "SyncDoc lets several people edit structured documents.",
    },
    { id: "block-003", type: "heading", level: 2, text: "Goals" },
    {
      id: "block-004",
      type: "paragraph",
      text: "Keep every change from every user. Nothing should be lost when two people type together.",
    },
    {
      id: "block-005",
      type: "paragraph",
      text: "Show",
    },
    { id: "block-006", type: "heading", level: 3, text: "Example" },
    {
      id: "block-007",
      type: "paragraph",
      text: "Each block has a unique ID.",
    },
    {
      id: "block-008",
      type: "code",
      language: "javascript",
      text: 'const block = {\n  id: "block-007",\n  type: "paragraph",\n};\n\nconsole.log(block.id);',
    },
  ],
};

const generic = (): AstRoot => ({
  type: "document",
  children: [
    { id: "block-001", type: "heading", level: 1, text: "Sample document" },
    {
      id: "block-002",
      type: "paragraph",
      text: "This is placeholder content.",
    },
  ],
});

export function getSampleDocument(id: string): AstRoot {
  if (id === "doc-1") return projectProposal;
  if (/^doc-[2-6]$/.test(id)) return generic();
  return { type: "document", children: [] };
}