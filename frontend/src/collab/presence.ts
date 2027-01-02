import type { Awareness } from "y-protocols/awareness";
import type { CollabUser } from "./collabClient";

export type RemotePresence = {
  id: string;
  name: string;
  color: string;
  blockId: string;
  start: number;
  end: number;
};

type Cursor = { blockId: string; start: number; end: number } | null;

export function publishCursor(
  awareness: Awareness,
  me: CollabUser,
  cursor: Cursor
) {
  awareness.setLocalState({
    user: { id: me.id, name: me.name, color: me.color },
    cursor,
  });
}

export function readRemote(awareness: Awareness): RemotePresence[] {
  const out: RemotePresence[] = [];
  awareness.getStates().forEach((state, clientId) => {
    if (clientId === awareness.clientID) return;
    const user = state.user as { name?: unknown; color?: unknown } | undefined;
    const cursor = state.cursor as
      | { blockId?: unknown; start?: unknown; end?: unknown }
      | null
      | undefined;
    if (!user || !cursor || typeof cursor.blockId !== "string") return;
    out.push({
      id: String(clientId),
      name: typeof user.name === "string" ? user.name : "Guest",
      color: typeof user.color === "string" ? user.color : "#2563eb",
      blockId: cursor.blockId,
      start: Number(cursor.start) || 0,
      end: Number(cursor.end) || 0,
    });
  });
  return out;
}