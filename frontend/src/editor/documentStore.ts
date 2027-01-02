import type { AstRoot } from "../types/ast";
import { getSampleDocument } from "../data/sampleDocuments";

const store = new Map<string, AstRoot>();

export function loadContent(id: string): AstRoot {
  return store.get(id) ?? getSampleDocument(id);
}

export function saveContent(id: string, root: AstRoot): void {
  store.set(id, root);
}