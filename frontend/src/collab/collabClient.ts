import * as Y from "yjs";
import { io } from "socket.io-client";
import {
  applyAwarenessUpdate,
  encodeAwarenessUpdate,
} from "y-protocols/awareness";
import type { Awareness } from "y-protocols/awareness";
import { getUserLabel } from "../services/session";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL as string | undefined;


export const isCollabEnabled = Boolean(SOCKET_URL);

export type CollabStatus = "connecting" | "connected" | "disconnected";
export type CollabUser = { id: string; name: string; color: string };

const REMOTE = "remote";
const SERVER = "server";
const COLORS = ["#2563eb", "#16a34a", "#db2777", "#ea580c", "#7c3aed", "#0891b2"];

export function colorFor(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}


export function getCollabUser(): CollabUser {
  let id = "";
  try {
    id = sessionStorage.getItem("syncdoc.tab") ?? "";
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem("syncdoc.tab", id);
    }
  } catch {
    id = crypto.randomUUID();
  }
  return { id, name: getUserLabel() || "Guest", color: colorFor(id) };
}

function decodeUpdate(raw: unknown): Uint8Array | null {
  try {
    if (raw instanceof Uint8Array) return raw;
    if (raw instanceof ArrayBuffer) return new Uint8Array(raw);
    if (ArrayBuffer.isView(raw)) {
      return new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    }
    if (typeof raw === "string") {
      const bin = atob(raw);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    if (Array.isArray(raw)) return Uint8Array.from(raw as number[]);
    const data = (raw as { data?: unknown } | null)?.data;
    if (Array.isArray(data)) return Uint8Array.from(data as number[]);
  } catch {
    return null;
  }
  return null;
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function parseUsers(raw: unknown): CollabUser[] {
  const list = Array.isArray(raw)
    ? raw
    : (raw as { users?: unknown } | null)?.users;
  if (!Array.isArray(list)) return [];

  const out: CollabUser[] = [];
  for (const item of list) {
    const u =
      item && typeof item === "object" && "user" in item
        ? (item as { user: unknown }).user
        : item;
    if (typeof u === "string") {
      out.push({ id: u, name: u, color: colorFor(u) });
    } else if (u && typeof u === "object") {
      const r = u as Record<string, unknown>;
      const id = String(r.userId ?? r.id ?? r.socketId ?? r.name ?? "");
      if (id) {
        out.push({
          id,
          name: String(r.name ?? "Guest"),
          color: colorFor(id),
        });
      }
    }
  }
  return out;
}

type Handlers = {
  onStatus: (status: CollabStatus) => void;
  onUsers: (users: CollabUser[]) => void;
  onSynced: () => void;
};

type UpdatePayload = { documentId?: string; update?: unknown } | null;
type AwarenessChange = {
  added: number[];
  updated: number[];
  removed: number[];
};

export function connectCollab(
  documentId: string,
  user: CollabUser,
  doc: Y.Doc,
  awareness: Awareness,
  handlers: Handlers
) {
  const socket = io(SOCKET_URL as string, {
    extraHeaders: SOCKET_URL?.includes("ngrok")
      ? { "ngrok-skip-browser-warning": "true" }
      : undefined,
  });

  let binary = true; 
  let syncedOnce = false;

  const send = (update: Uint8Array) => {
    socket.emit("document-update", {
      documentId,
      update: binary ? update : toBase64(update),
    });
  };

  const apply = (raw: unknown) => {
    if (typeof raw === "string") binary = false;
    const bytes = decodeUpdate(raw);
    if (bytes) Y.applyUpdate(doc, bytes, REMOTE);
  };

  
  const onLocalUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin !== REMOTE) send(update);
  };
  doc.on("update", onLocalUpdate);

  
  const onAwarenessUpdate = (change: AwarenessChange, origin: unknown) => {
    if (origin === SERVER) return;
    const changed = change.added.concat(change.updated, change.removed);
    if (changed.length === 0) return;
    socket.emit("awareness-update", {
      documentId,
      update: encodeAwarenessUpdate(awareness, changed),
    });
  };
  awareness.on("update", onAwarenessUpdate);

  const applyAwareness = (raw: unknown) => {
    const bytes = decodeUpdate(raw);
    if (!bytes) return;
    try {
      applyAwarenessUpdate(awareness, bytes, SERVER);
    } catch {
      
    }
  };

  const handleAwarenessPayload = (payload: unknown) => {
    if (Array.isArray(payload)) {
      payload.forEach(handleAwarenessPayload);
      return;
    }
    const p = payload as {
      documentId?: string;
      update?: unknown;
      updates?: unknown;
    } | null;
    if (!p || typeof p !== "object") return;
    if (p.documentId && p.documentId !== documentId) return;
    if (Array.isArray(p.updates)) p.updates.forEach(applyAwareness);
    if (p.update !== undefined) applyAwareness(p.update);
  };

  socket.on("connect", () => {
    handlers.onStatus("connected");
    socket.emit("join-document", {
      documentId,
      user: { id: user.id, name: user.name },
    });
    socket.emit("awareness-update", {
      documentId,
      update: encodeAwarenessUpdate(awareness, [doc.clientID]),
    });
  });
  socket.on("disconnect", () => handlers.onStatus("disconnected"));
  socket.on("connect_error", () => handlers.onStatus("disconnected"));

  socket.on("document-sync", (payload: UpdatePayload) => {
    if (!payload) return;
    if (payload.documentId && payload.documentId !== documentId) return;
    apply(payload.update);
    if (syncedOnce) {
      
      send(Y.encodeStateAsUpdate(doc));
    } else {
      syncedOnce = true;
      handlers.onSynced();
    }
  });

  socket.on("document-update", (payload: UpdatePayload) => {
    if (!payload) return;
    if (payload.documentId && payload.documentId !== documentId) return;
    apply(payload.update);
  });

  socket.on("awareness-update", handleAwarenessPayload);
  socket.on("awareness-state", handleAwarenessPayload);

  socket.on("active-users", (raw: unknown) =>
    handlers.onUsers(parseUsers(raw))
  );

  return {
    destroy() {
      doc.off("update", onLocalUpdate);
      awareness.off("update", onAwarenessUpdate);
      socket.disconnect();
    },
  };
}