import type { BlockNode, HeadingLevel, ParagraphNode } from "../types/ast";

export const DEFAULT_LANGUAGE = "javascript";

export function newBlockId(): string {
  return `block-${crypto.randomUUID().slice(0, 8)}`;
}

export function newParagraph(): ParagraphNode {
  return { id: newBlockId(), type: "paragraph", text: "" };
}

export function blockTypeValue(block: BlockNode): string {
  return block.type === "heading" ? `heading-${block.level}` : block.type;
}

export function convertBlock(block: BlockNode, value: string): BlockNode {
  const { id, text } = block;
  if (value === "code") {
    const language = block.type === "code" ? block.language : DEFAULT_LANGUAGE;
    return { id, type: "code", language, text };
  }
  if (value.startsWith("heading-")) {
    const level = Number(value.split("-")[1]) as HeadingLevel;
    return { id, type: "heading", level, text };
  }
  return { id, type: "paragraph", text };
}