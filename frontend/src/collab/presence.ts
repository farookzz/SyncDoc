import * as Y from "yjs";
import { LOCAL } from "./yblocks";
import type { CollabUser } from "./collabClient";

type Entry = {
  name: string;
  color: string;
  blockId: string | null;
  start: number;
  end: number;
  beat: number;
};

export type RemotePresence = {
  id: string;
  name: string;
  color: string;
  blockId: string;
  start: number;
  end: number;
};

export type SeenMap = Map<string, { beat: number; at: number }>;

const STALE_MS = 15000;
const DROP_MS = 60000;

export const presenceOf = (doc: Y.Doc) => doc.getMap<Entry>("presence");

export function publishPresence(
  doc: Y.Doc,
  me: CollabUser,
  blockId: string | null,
  start: number,
  end: number,
  beat: number
) {
  doc.transact(() => {
    presenceOf(doc).set(me.id, {
      name: me.name,
      color: me.color,
      blockId,
      start,
      end,
      beat,
    });
  }, LOCAL);
}

export function clearPresence(doc: Y.Doc, id: string) {
  doc.transact(() => {
    presenceOf(doc).delete(id);
  }, LOCAL);
}

export function readPresence(
  doc: Y.Doc,
  myId: string,
  seen: SeenMap
): RemotePresence[] {
  const now = Date.now();
  const out: RemotePresence[] = [];
  const dead: string[] = [];
  const map = presenceOf(doc);

  map.forEach((e, id) => {
    if (id === myId) return;
    let rec = seen.get(id);
    if (!rec || rec.beat !== e.beat) {
      rec = { beat: e.beat, at: now };
      seen.set(id, rec);
    }
    const age = now - rec.at;
    if (age > DROP_MS) {
      dead.push(id);
      return;
    }
    if (age > STALE_MS || !e.blockId) return;
    out.push({
      id,
      name: e.name,
      color: e.color,
      blockId: e.blockId,
      start: Number(e.start) || 0,
      end: Number(e.end) || 0,
    });
  });

  if (dead.length > 0) {
    doc.transact(() => {
      dead.forEach((id) => {
        map.delete(id);
        seen.delete(id);
      });
    }, LOCAL);
  }
  return out;
}