import type { BlockNode } from "../../types/ast";
import HeadingBlock from "./HeadingBlock";
import ParagraphBlock from "./ParagraphBlock";
import CodeBlock from "./CodeBlock";
import "./blocks.css";

function renderBlock(node: BlockNode) {
  switch (node.type) {
    case "heading":
      return (
        <HeadingBlock id={node.id} level={node.level} text={node.text} />
      );
    case "paragraph":
      return <ParagraphBlock id={node.id} text={node.text} />;
    case "code":
      return (
        <CodeBlock id={node.id} code={node.text} language={node.language} />
      );
    default: {
      const unknown = node as { id?: string };
      return (
        <p className="block block-unknown" data-block-id={unknown.id}>
          Unsupported block type
        </p>
      );
    }
  }
}

type Props = { nodes: BlockNode[] };

export default function BlockRenderer({ nodes }: Props) {
  return (
    <>
      {nodes.map((node) => (
        <div key={node.id} className="block-wrap">
          {renderBlock(node)}
        </div>
      ))}
    </>
  );
}