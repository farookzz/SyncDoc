import type { HeadingLevel } from "../../types/ast";

type Props = { id: string; level: HeadingLevel; text: string };

const tags = { 1: "h1", 2: "h2", 3: "h3", 4: "h4", 5: "h5", 6: "h6" } as const;

export default function HeadingBlock({ id, level, text }: Props) {
  const Tag = tags[level];
  return (
    <Tag className={`block block-heading block-h${level}`} data-block-id={id}>
      {text}
    </Tag>
  );
}