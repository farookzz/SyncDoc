import { apiRequest } from "./apiClient";
import { DEFAULT_LANGUAGE } from "../editor/blockOps";
import type { DocumentSummary } from "../data/documents";
import type {
  AstRoot,
  BlockNode,
  DocumentData,
  HeadingLevel,
} from "../types/ast";

type Envelope = { status?: string; message?: string; data?: unknown };

function normalizeContent(raw: unknown): AstRoot {
  const children: BlockNode[] = [];
  const list = (raw as { children?: unknown } | null)?.children;

  if (Array.isArray(list)) {
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const b = item as Record<string, unknown>;
      const id = typeof b.id === "string" && b.id ? b.id : null;
      if (!id) continue;
      const text = typeof b.text === "string" ? b.text : "";

      if (b.type === "heading") {
        const n = Number(b.level);
        const level = (
          Number.isInteger(n) && n >= 1 && n <= 6 ? n : 1
        ) as HeadingLevel;
        children.push({ id, type: "heading", level, text });
      } else if (b.type === "paragraph") {
        children.push({ id, type: "paragraph", text });
      } else if (b.type === "code") {
        const language =
          typeof b.language === "string" && b.language.trim()
            ? b.language
            : DEFAULT_LANGUAGE;
        children.push({ id, type: "code", language, text });
      }
    }
  }
  return { type: "document", children };
}

function normalizeDocument(raw: unknown): DocumentData {
  if (!raw || typeof raw !== "object") {
    throw new Error("Unexpected response from the server.");
  }
  const d = raw as Record<string, unknown>;
  const id = String(d.id ?? d._id ?? "");
  if (!id) throw new Error("The server did not return a document ID.");

  return {
    id,
    title: typeof d.title === "string" ? d.title : "Untitled document",
    content: normalizeContent(d.content),
    ownerId: String(d.ownerId ?? ""),
    createdAt: String(d.createdAt ?? ""),
    updatedAt: String(d.updatedAt ?? ""),
  };
}

// POST /api/documents
export async function createDocument(title: string): Promise<DocumentData> {
  const res = await apiRequest<Envelope>("POST", "/documents", {
    title,
    content: { type: "document", children: [] },
  });
  return normalizeDocument(res.data);
}

// GET /api/documents/:id
export async function getDocument(id: string): Promise<DocumentData> {
  const res = await apiRequest<Envelope>(
    "GET",
    `/documents/${encodeURIComponent(id)}`
  );
  return normalizeDocument(res.data);
}

// GET /api/documents
export async function listDocuments(): Promise<DocumentSummary[]> {
  const res = await apiRequest<Envelope>("GET", "/documents");
  const raw = res.data;
  const list = Array.isArray(raw)
    ? raw
    : (raw as { documents?: unknown } | null)?.documents;
  if (!Array.isArray(list)) return [];

  const out: DocumentSummary[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const d = item as Record<string, unknown>;
    const id = String(d.id ?? d._id ?? "");
    if (!id) continue;
    out.push({
      id,
      title: typeof d.title === "string" ? d.title : "Untitled document",
      updatedAt:
        typeof d.updatedAt === "string"
          ? d.updatedAt
          : new Date().toISOString(),
      collaborators: [],
    });
  }
  return out;
}

// PUT /api/documents/:id
export async function updateDocument(
  id: string,
  title: string,
  content: AstRoot
): Promise<DocumentData> {
  const res = await apiRequest<Envelope>(
    "PUT",
    `/documents/${encodeURIComponent(id)}`,
    { title, content }
  );
  return normalizeDocument(res.data);
}