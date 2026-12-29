import type { AstRoot } from "../types/ast";
import { apiRequest } from "./api";

export type DocumentData = {
  id: string;
  title: string;
  content: AstRoot;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
};

type DocumentsResponse = {
  status: string;
  message: string;
  data: DocumentData[];
};

type DocumentResponse = {
  status: string;
  message: string;
  data: DocumentData;
};

export async function fetchDocuments(): Promise<DocumentData[]> {
  const response = await apiRequest<DocumentsResponse>("/documents");
  return response.data;
}

export async function createDocument(title: string): Promise<DocumentData> {
  const response = await apiRequest<DocumentResponse>("/documents", {
    method: "POST",
    body: JSON.stringify({
      title,
      content: { type: "document", children: [] },
    }),
  });

  return response.data;
}

export async function getDocument(
  documentId: string
): Promise<DocumentData> {
  const response = await apiRequest<DocumentResponse>(
    `/documents/${documentId}`
  );

  return response.data;
}
export async function updateDocument(
  documentId: string,
  updates: {
    title?: string;
    content?: AstRoot;
  }
): Promise<DocumentData> {
  const response = await apiRequest<DocumentResponse>(
    `/documents/${documentId}`,
    {
      method: "PUT",
      body: JSON.stringify(updates),
    }
  );

  return response.data;
}
