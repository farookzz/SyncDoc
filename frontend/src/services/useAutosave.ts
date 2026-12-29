import { useEffect, useRef, useState } from "react";
import { updateDocument } from "./documentsApi";
import type { BlockNode } from "../types/ast";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

const DELAY_MS = 1500;

export function useAutosave(
  documentId: string,
  title: string,
  blocks: BlockNode[] | null
) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  const latest = useRef<{ title: string; blocks: BlockNode[] | null }>({
    title,
    blocks,
  });
  const lastSaved = useRef<string | null>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    latest.current = { title, blocks };
  });

  const key = blocks === null ? null : JSON.stringify({ title, blocks });

  useEffect(() => {
    if (key === null) return;
    if (lastSaved.current === null) {
      lastSaved.current = key; 
      return;
    }
    if (key === lastSaved.current) return;

    const timer = window.setTimeout(() => {
      if (inFlight.current) {
        setTick((n) => n + 1);
        return;
      }
      const { title: t, blocks: b } = latest.current;
      if (b === null) return;
      const snapshot = JSON.stringify({ title: t, blocks: b });
      if (snapshot === lastSaved.current) return;

      inFlight.current = true;
      setStatus("saving");
      setError("");
      updateDocument(documentId, t, { type: "document", children: b })
        .then(() => {
          lastSaved.current = snapshot;
          setStatus("saved");
          const now = latest.current;
          const nowKey = JSON.stringify({
            title: now.title,
            blocks: now.blocks,
          });
          if (nowKey !== snapshot) setTick((n) => n + 1);
        })
        .catch((err) => {
          setStatus("error");
          setError(err instanceof Error ? err.message : "Could not save.");
        })
        .finally(() => {
          inFlight.current = false;
        });
    }, DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [key, tick, documentId]);

  return { status, error };
}