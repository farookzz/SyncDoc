import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import * as Y from "yjs";
import type { AstRoot, BlockNode } from "../../types/ast";
import { blockTypeValue, newParagraph } from "../../editor/blockOps";
import { connectCollab, getCollabUser } from "../../collab/collabClient";
import type { CollabStatus, CollabUser } from "../../collab/collabClient";
import {
  clearPresence,
  presenceOf,
  publishPresence,
  readPresence,
} from "../../collab/presence";
import type { RemotePresence, SeenMap } from "../../collab/presence";
import {
  LOCAL,
  addBlockAfter,
  blocksOf,
  convertYBlock,
  removeYBlock,
  seedIfEmpty,
  setBlockText,
  setYLanguage,
  shiftIndex,
  toBlocks,
} from "../../collab/yblocks";
import BlockRenderer from "../blocks/BlockRenderer";
import EditableBlock from "./EditableBlock";
import "./editor.css";

type Props = {
  documentId: string;
  initial: AstRoot;
  onBlocks?: (blocks: BlockNode[]) => void;
};

const STATUS_TEXT: Record<CollabStatus, string> = {
  connecting: "Connecting to live editing...",
  connected: "Live editing is on",
  disconnected: "Live server not reachable",
};

export default function CollabEditor({ documentId, initial, onBlocks }: Props) {
  const [me] = useState<CollabUser>(() => getCollabUser());
  const docRef = useRef<Y.Doc | null>(null);
  const initialRef = useRef(initial);
  const [blocks, setBlocks] = useState<BlockNode[]>([]);
  const [status, setStatus] = useState<CollabStatus>("connecting");
  const [users, setUsers] = useState<CollabUser[]>([]);
  const [remote, setRemote] = useState<RemotePresence[]>([]);
  const [synced, setSynced] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [langDraft, setLangDraft] = useState<string | null>(null);

  const elements = useRef(new Map<string, HTMLTextAreaElement>());
  const pendingFocus = useRef<string | null>(null);
  const pendingSel = useRef<{ id: string; start: number; end: number } | null>(
    null
  );

  const seen = useRef<SeenMap>(new Map());
  const beat = useRef(0);
  const cursorTimer = useRef<number | null>(null);
  const lastCursor = useRef<{
    blockId: string | null;
    start: number;
    end: number;
  }>({ blockId: null, start: 0, end: 0 });

  const sendPresence = useCallback(() => {
    const d = docRef.current;
    if (!d) return;
    beat.current += 1;
    const c = lastCursor.current;
    publishPresence(d, me, c.blockId, c.start, c.end, beat.current);
  }, [me]);

  function handleCursor(id: string, start: number, end: number) {
    lastCursor.current = { blockId: id, start, end };
    if (cursorTimer.current !== null) return;
    cursorTimer.current = window.setTimeout(() => {
      cursorTimer.current = null;
      sendPresence();
    }, 120);
  }

  function handleBlurBlock() {
    window.setTimeout(() => {
      if (document.activeElement instanceof HTMLTextAreaElement) return;
      lastCursor.current = { blockId: null, start: 0, end: 0 };
      sendPresence();
    }, 150);
  }

  useEffect(() => {
    setBlocks([]);
    setSynced(false);
    setStatus("connecting");
    setUsers([]);
    setRemote([]);
    seen.current = new Map();
    lastCursor.current = { blockId: null, start: 0, end: 0 };

    const doc = new Y.Doc();
    docRef.current = doc;
    const arr = blocksOf(doc);
    const presence = presenceOf(doc);

    const observer: Parameters<typeof arr.observeDeep>[0] = (events, tr) => {
      if (tr.origin !== LOCAL) {
        const el = document.activeElement;
        if (el instanceof HTMLTextAreaElement) {
          const id = el
            .closest("[data-block-id]")
            ?.getAttribute("data-block-id");
          if (id) {
            let start = el.selectionStart;
            let end = el.selectionEnd;
            let touched = false;
            for (const ev of events) {
              if (!(ev instanceof Y.YTextEvent)) continue;
              const owner = ev.target.parent;
              if (owner instanceof Y.Map && owner.get("id") === id) {
                start = shiftIndex(start, ev.delta);
                end = shiftIndex(end, ev.delta);
                touched = true;
              }
            }
            if (touched) pendingSel.current = { id, start, end };
          }
        }
      }
      setBlocks(toBlocks(arr));
    };
    arr.observeDeep(observer);

    const refreshRemote = () =>
      setRemote(readPresence(doc, me.id, seen.current));
    presence.observe(refreshRemote);

    const conn = connectCollab(documentId, me, doc, {
      onStatus: setStatus,
      onUsers: setUsers,
      onSynced: () => {
        seedIfEmpty(doc, initialRef.current.children);
        setBlocks(toBlocks(arr));
        setSynced(true);
      },
    });

    const timer = window.setInterval(() => {
      if (lastCursor.current.blockId) sendPresence();
      refreshRemote();
    }, 5000);
    const onUnload = () => clearPresence(doc, me.id);
    window.addEventListener("beforeunload", onUnload);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("beforeunload", onUnload);
      if (cursorTimer.current !== null) {
        window.clearTimeout(cursorTimer.current);
        cursorTimer.current = null;
      }
      clearPresence(doc, me.id);
      conn.destroy();
      presence.unobserve(refreshRemote);
      arr.unobserveDeep(observer);
      doc.destroy();
      docRef.current = null;
    };
  }, [documentId, me, sendPresence]);

  useLayoutEffect(() => {
    const focusId = pendingFocus.current;
    if (focusId) {
      const el = elements.current.get(focusId);
      if (el) {
        pendingFocus.current = null;
        el.focus();
        const end = el.value.length;
        el.setSelectionRange(end, end);
      }
    }
    const sel = pendingSel.current;
    if (sel) {
      pendingSel.current = null;
      const el = elements.current.get(sel.id);
      if (el && document.activeElement === el) {
        const len = el.value.length;
        const start = Math.min(sel.start, len);
        const end = Math.min(sel.end, len);
        el.setSelectionRange(start, end);
        handleCursor(sel.id, start, end);
      }
    }
  });

  useEffect(() => {
    if (synced) onBlocks?.(blocks);
  }, [synced, blocks, onBlocks]);

  const active = blocks.find((b) => b.id === activeId) ?? null;

  function updateText(id: string, text: string) {
    const d = docRef.current;
    if (d) setBlockText(d, id, text);
  }

  function addAfter(id: string | null) {
    const d = docRef.current;
    if (!d) return;
    const block = newParagraph();
    pendingFocus.current = block.id;
    addBlockAfter(d, id, block);
    setActiveId(block.id);
  }

  function removeBlock(id: string) {
    const d = docRef.current;
    const index = blocks.findIndex((b) => b.id === id);
    if (!d || index === -1 || blocks.length <= 1) return;
    const target = blocks[index > 0 ? index - 1 : 1].id;
    pendingFocus.current = target;
    removeYBlock(d, id);
    setActiveId(target);
  }

  function changeType(value: string) {
    const d = docRef.current;
    if (!d || !activeId) return;
    pendingFocus.current = activeId;
    convertYBlock(d, activeId, value);
  }

  function changeLanguage(language: string) {
    const d = docRef.current;
    if (!d || !activeId) return;
    setYLanguage(d, activeId, language);
  }

  const uniqueUsers = users.filter(
    (u, i) => users.findIndex((x) => x.id === u.id) === i
  );

  const statusBar = (
    <div className="co-bar">
      <span className={`co-dot co-${status}`} />
      <span>{STATUS_TEXT[status]}</span>
      <div className="co-users">
        {uniqueUsers.map((u) => (
          <span
            key={u.id}
            className="co-avatar"
            style={{ background: u.color }}
            title={u.name}
          >
            {u.name.charAt(0).toUpperCase()}
          </span>
        ))}
      </div>
    </div>
  );

  if (!synced) {
    return (
      <>
        {statusBar}
        <article className="paper">
          <BlockRenderer nodes={initial.children} />
        </article>
      </>
    );
  }

  return (
    <>
      {statusBar}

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
            value={langDraft ?? active.language}
            placeholder="language"
            aria-label="Code language"
            onChange={(e) => {
              setLangDraft(e.target.value);
              if (e.target.value.trim()) changeLanguage(e.target.value.trim());
            }}
            onBlur={() => setLangDraft(null)}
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
            remote={remote.filter((u) => u.blockId === block.id)}
            onTextChange={updateText}
            onActivate={setActiveId}
            onEnter={addAfter}
            onBackspaceEmpty={removeBlock}
            onCursor={handleCursor}
            onBlurBlock={handleBlurBlock}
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