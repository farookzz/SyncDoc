import type { DocumentSummary } from "../data/documents";
import { RECENT_KEY } from "./session";

export function listRecent(): DocumentSummary[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as DocumentSummary[]) : [];
  } catch {
    return [];
  }
}

export function addRecent(doc: DocumentSummary) {
  try {
    const next = [doc, ...listRecent().filter((d) => d.id !== doc.id)].slice(
      0,
      50
    );
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
  }
}