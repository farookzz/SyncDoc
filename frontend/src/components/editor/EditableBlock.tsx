import type { KeyboardEvent, SyntheticEvent } from "react";
import type { BlockNode } from "../../types/ast";
import type { RemotePresence } from "../../collab/presence";
import AutoTextarea from "./AutoTextarea";
import RemoteCarets from "./RemoteCarets";

type Props = {
  block: BlockNode;
  active: boolean;
  remote?: RemotePresence[];
  onTextChange: (id: string, text: string) => void;
  onActivate: (id: string) => void;
  onEnter: (id: string) => void;
  onBackspaceEmpty: (id: string) => void;
  onElement: (id: string, el: HTMLTextAreaElement | null) => void;
  onCursor?: (id: string, start: number, end: number) => void;
  onBlurBlock?: () => void;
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
  remote = [],
  onTextChange,
  onActivate,
  onEnter,
  onBackspaceEmpty,
  onElement,
  onCursor,
  onBlurBlock,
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

  const reportCursor = (e: SyntheticEvent<HTMLDivElement>) => {
    const t = e.target;
    if (onCursor && t instanceof HTMLTextAreaElement) {
      onCursor(block.id, t.selectionStart, t.selectionEnd);
    }
  };

  const className = inputClass(block);

  return (
    <div
      className={`eb${active ? " eb-active" : ""}`}
      data-block-id={block.id}
      style={
        remote.length > 0 && !active
          ? { borderLeftColor: remote[0].color }
          : undefined
      }
      onSelect={reportCursor}
      onFocus={reportCursor}
      onBlur={() => onBlurBlock?.()}
    >
      {block.type === "code" && (
        <span className="eb-lang">{block.language}</span>
      )}
      {remote.length > 0 && (
        <div className="eb-editors">
          {remote.map((u) => (
            <span
              key={u.id}
              className="eb-editor"
              style={{ background: u.color }}
            >
              {u.name} is editing
            </span>
          ))}
        </div>
      )}
      <AutoTextarea
        value={block.text}
        className={className}
        placeholder={placeholderFor(block)}
        spellCheck={block.type !== "code"}
        ariaLabel={`${block.type} block`}
        onChange={(text) => onTextChange(block.id, text)}
        onKeyDown={handleKeyDown}
        onFocus={() => onActivate(block.id)}
        onElement={(el) => onElement(block.id, el)}
      />
      <RemoteCarets block={block} users={remote} className={className} />
    </div>
  );
}