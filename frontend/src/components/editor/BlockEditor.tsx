import { useEffect, useRef, useState } from "react";
import type { AstRoot, BlockNode } from "../../types/ast";
import {
  DEFAULT_LANGUAGE,
  blockTypeValue,
  convertBlock,
  newParagraph,
} from "../../editor/blockOps";
import { saveContent } from "../../editor/documentStore";
import EditableBlock from "./EditableBlock";
import "./editor.css";

type Props = {
  documentId: string;
  initial: AstRoot;
  onBlocks?: (blocks: BlockNode[]) => void;
};

export default function BlockEditor({ documentId, initial, onBlocks }: Props) {
  const [blocks, setBlocks] = useState<BlockNode[]>(() =>
    initial.children.length > 0 ? initial.children : [newParagraph()]
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const elements = useRef(new Map<string, HTMLTextAreaElement>());
  const pendingFocus = useRef<string | null>(null);

  const active = blocks.find((b) => b.id === activeId) ?? null;

  useEffect(() => {
    saveContent(documentId, { type: "document", children: blocks });
  }, [documentId, blocks]);

  useEffect(() => {
    onBlocks?.(blocks);
  }, [blocks, onBlocks]);

  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    const el = elements.current.get(id);
    if (!el) return;
    pendingFocus.current = null;
    el.focus();
    const end = el.value.length;
    el.setSelectionRange(end, end);
  }, [blocks]);

  function updateText(id: string, text: string) {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, text } : b)));
  }

  function addAfter(id: string | null) {
    const block = newParagraph();
    const index = id ? blocks.findIndex((b) => b.id === id) : -1;
    const at = index === -1 ? blocks.length : index + 1;
    pendingFocus.current = block.id;
    setBlocks([...blocks.slice(0, at), block, ...blocks.slice(at)]);
    setActiveId(block.id);
  }

  function removeBlock(id: string) {
    if (blocks.length <= 1) return;
    const index = blocks.findIndex((b) => b.id === id);
    if (index === -1) return;
    const next = blocks.filter((b) => b.id !== id);
    const target = next[Math.max(0, index - 1)].id;
    pendingFocus.current = target;
    setBlocks(next);
    setActiveId(target);
  }

  function changeType(value: string) {
    if (!activeId) return;
    pendingFocus.current = activeId;
    setBlocks((prev) =>
      prev.map((b) => (b.id === activeId ? convertBlock(b, value) : b))
    );
  }

  function changeLanguage(language: string) {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === activeId && b.type === "code" ? { ...b, language } : b
      )
    );
  }

  function finishLanguage() {
    setBlocks((prev) =>
      prev.map((b) =>
        b.id === activeId && b.type === "code"
          ? { ...b, language: b.language.trim() || DEFAULT_LANGUAGE }
          : b
      )
    );
  }

  return (
    <>
      <div className="eb-toolbar" role="toolbar" aria-label="Block tools">
        <select
          value={active ? blockTypeValue(active) : ""}
          onChange={(e) => changeType(e.target.value)}
          disabled={!active}
          aria-label="Block type"
        >
          {!active && <option value="">Select a block</option>}
          <option value="paragraph">Paragraph</option>
          {[1, 2, 3, 4, 5, 6].map((level) => (
            <option key={level} value={`heading-${level}`}>
              Heading {level}
            </option>
          ))}
          <option value="code">Code</option>
        </select>

        {active?.type === "code" && (
          <input
            className="eb-lang-input"
            value={active.language}
            placeholder="language"
            aria-label="Code language"
            onChange={(e) => changeLanguage(e.target.value)}
            onBlur={finishLanguage}
          />
        )}

        <button type="button" onClick={() => addAfter(activeId)}>
          + Block
        </button>
        <button
          type="button"
          className="eb-danger"
          onClick={() => activeId && removeBlock(activeId)}
          disabled={!active || blocks.length <= 1}
        >
          Delete
        </button>
      </div>

      <article className="paper">
        {blocks.map((block) => (
          <EditableBlock
            key={block.id}
            block={block}
            active={block.id === activeId}
            onTextChange={updateText}
            onActivate={setActiveId}
            onEnter={addAfter}
            onBackspaceEmpty={removeBlock}
            onElement={(id, el) => {
              if (el) elements.current.set(id, el);
              else elements.current.delete(id);
            }}
          />
        ))}
      </article>

      <p className="eb-hint">
        Enter adds a new block. Shift + Enter adds a new line. Backspace on an
        empty block removes it.
      </p>
    </>
  );
}