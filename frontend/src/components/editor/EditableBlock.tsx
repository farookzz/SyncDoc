import type { KeyboardEvent } from "react";
import type { BlockNode } from "../../types/ast";
import AutoTextarea from "./AutoTextarea";

type Props = {
  block: BlockNode;
  active: boolean;
  onTextChange: (id: string, text: string) => void;
  onActivate: (id: string) => void;
  onEnter: (id: string) => void;
  onBackspaceEmpty: (id: string) => void;
  onElement: (id: string, el: HTMLTextAreaElement | null) => void;
};

function inputClass(block: BlockNode): string {
  if (block.type === "heading") return `eb-input eb-h${block.level}`;
  if (block.type === "code") return "eb-input eb-code";
  return "eb-input eb-paragraph";
}

function placeholderFor(block: BlockNode): string {
  if (block.type === "heading") return "Heading";
  if (block.type === "code") return "Write code...";
  return "Write something...";
}

export default function EditableBlock({
  block,
  active,
  onTextChange,
  onActivate,
  onEnter,
  onBackspaceEmpty,
  onElement,
}: Props) {
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {

    if (e.nativeEvent.isComposing) return;

    if (e.key === "Enter" && !e.shiftKey && block.type !== "code") {
      e.preventDefault();
      onEnter(block.id);
    } else if (e.key === "Backspace" && block.text === "") {
      e.preventDefault();
      onBackspaceEmpty(block.id);
    }
  };

  return (
    <div className={`eb${active ? " eb-active" : ""}`} data-block-id={block.id}>
      {block.type === "code" && (
        <span className="eb-lang">{block.language}</span>
      )}
      <AutoTextarea
        value={block.text}
        className={inputClass(block)}
        placeholder={placeholderFor(block)}
        spellCheck={block.type !== "code"}
        ariaLabel={`${block.type} block`}
        onChange={(text) => onTextChange(block.id, text)}
        onKeyDown={handleKeyDown}
        onFocus={() => onActivate(block.id)}
        onElement={(el) => onElement(block.id, el)}
      />
    </div>
  );
}