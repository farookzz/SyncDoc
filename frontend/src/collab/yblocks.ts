import * as Y from "yjs";
import type { BlockNode, HeadingLevel } from "../types/ast";
import { DEFAULT_LANGUAGE } from "../editor/blockOps";


export const LOCAL = "local";

export type YBlock = Y.Map<unknown>;

export const blocksOf = (doc: Y.Doc): Y.Array<YBlock> =>
  doc.getArray<YBlock>("blocks");

function makeBlock(b: BlockNode): YBlock {
  const m = new Y.Map<unknown>();
  m.set("id", b.id);
  m.set("type", b.type);
  if (b.type === "heading") m.set("level", b.level);
  if (b.type === "code") m.set("language", b.language);
  m.set("text", new Y.Text(b.text));
  return m;
}

function indexOfBlock(arr: Y.Array<YBlock>, id: string): number {
  let found = -1;
  arr.forEach((m, i) => {
    if (found === -1 && m.get("id") === id) found = i;
  });
  return found;
}

export function toBlocks(arr: Y.Array<YBlock>): BlockNode[] {
  const out: BlockNode[] = [];
  const seen = new Set<string>();

  arr.forEach((m) => {
    const id = m.get("id");
    if (typeof id !== "string" || seen.has(id)) return;
    seen.add(id);
    const t = m.get("text");
    const text = t instanceof Y.Text ? t.toString() : "";
    const type = m.get("type");

    if (type === "heading") {
      const n = Number(m.get("level"));
      const level = (
        Number.isInteger(n) && n >= 1 && n <= 6 ? n : 1
      ) as HeadingLevel;
      out.push({ id, type: "heading", level, text });
    } else if (type === "paragraph") {
      out.push({ id, type: "paragraph", text });
    } else if (type === "code") {
      const lang = m.get("language");
      out.push({
        id,
        type: "code",
        language:
          typeof lang === "string" && lang.trim() ? lang : DEFAULT_LANGUAGE,
        text,
      });
    }
  });
  return out;
}

export function seedIfEmpty(doc: Y.Doc, blocks: BlockNode[]) {
  const arr = blocksOf(doc);
  const meta = doc.getMap<boolean>("meta");
  if (arr.length > 0 || meta.get("seeded")) return;

  const initial: BlockNode[] =
    blocks.length > 0
      ? blocks
      : [{ id: "block-initial", type: "paragraph", text: "" }];

  doc.transact(() => {
    arr.insert(0, initial.map(makeBlock));
    meta.set("seeded", true);
  }, LOCAL);
}

export function setBlockText(doc: Y.Doc, id: string, next: string) {
  const arr = blocksOf(doc);
  const i = indexOfBlock(arr, id);
  if (i === -1) return;
  const t = arr.get(i).get("text");
  if (!(t instanceof Y.Text)) return;

  const prev = t.toString();
  if (prev === next) return;

  let start = 0;
  const max = Math.min(prev.length, next.length);
  while (start < max && prev[start] === next[start]) start++;

  let endPrev = prev.length;
  let endNext = next.length;
  while (
    endPrev > start &&
    endNext > start &&
    prev[endPrev - 1] === next[endNext - 1]
  ) {
    endPrev--;
    endNext--;
  }

  doc.transact(() => {
    if (endPrev > start) t.delete(start, endPrev - start);
    if (endNext > start) t.insert(start, next.slice(start, endNext));
  }, LOCAL);
}

export function addBlockAfter(
  doc: Y.Doc,
  afterId: string | null,
  block: BlockNode
) {
  const arr = blocksOf(doc);
  const i = afterId ? indexOfBlock(arr, afterId) : -1;
  const at = i === -1 ? arr.length : i + 1;
  doc.transact(() => {
    arr.insert(at, [makeBlock(block)]);
  }, LOCAL);
}

export function removeYBlock(doc: Y.Doc, id: string) {
  const arr = blocksOf(doc);
  if (arr.length <= 1) return;
  const i = indexOfBlock(arr, id);
  if (i === -1) return;
  doc.transact(() => {
    arr.delete(i, 1);
  }, LOCAL);
}

export function convertYBlock(doc: Y.Doc, id: string, value: string) {
  const arr = blocksOf(doc);
  const i = indexOfBlock(arr, id);
  if (i === -1) return;
  const m = arr.get(i);

  doc.transact(() => {
    if (value === "code") {
      m.set("type", "code");
      const lang = m.get("language");
      if (typeof lang !== "string" || !lang.trim()) {
        m.set("language", DEFAULT_LANGUAGE);
      }
      m.delete("level");
    } else if (value.startsWith("heading-")) {
      m.set("type", "heading");
      m.set("level", Number(value.split("-")[1]));
      m.delete("language");
    } else {
      m.set("type", "paragraph");
      m.delete("level");
      m.delete("language");
    }
  }, LOCAL);
}

export function setYLanguage(doc: Y.Doc, id: string, language: string) {
  const arr = blocksOf(doc);
  const i = indexOfBlock(arr, id);
  if (i === -1) return;
  const m = arr.get(i);
  if (m.get("type") !== "code") return;
  doc.transact(() => {
    m.set("language", language);
  }, LOCAL);
}

type DeltaOp = { insert?: unknown; delete?: number; retain?: number };

export function shiftIndex(index: number, delta: DeltaOp[]): number {
  let pos = 0;
  let next = index;
  for (const op of delta) {
    if (op.retain) {
      pos += op.retain;
    } else if (op.delete) {
      next -= Math.max(0, Math.min(index, pos + op.delete) - pos);
      pos += op.delete;
    } else if (op.insert !== undefined) {
      const len = typeof op.insert === "string" ? op.insert.length : 1;
      if (pos < index) next += len;
    }
  }
  return Math.max(0, next);
}