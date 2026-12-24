export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type HeadingNode = {
  id: string;
  type: "heading";
  level: HeadingLevel;
  text: string;
};

export type ParagraphNode = {
  id: string;
  type: "paragraph";
  text: string;
};

export type CodeNode = {
  id: string;
  type: "code";
  language: string;
  text: string;
};

export type BlockNode = HeadingNode | ParagraphNode | CodeNode;

export type AstRoot = {
  type: "document";
  children: BlockNode[];
};

export type DocumentData = {
  id: string;
  title: string;
  content: AstRoot;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};