
import { useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { currentUser } from "../data/documents";
import type { DocsOutletContext, DocumentSummary } from "../data/documents";
import {
  fetchDocuments,
  createDocument as createDocumentApi,
} from "../services/documents";
import "./AppLayout.css";

export default function AppLayout() {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDocuments = async () => {
      try {
        const data = await fetchDocuments();

        setDocuments(
          data.map((doc) => ({
            id: doc.id,
            title: doc.title,
            updatedAt: doc.updatedAt || new Date().toISOString(),
            collaborators: [currentUser],
          }))
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load documents"
        );
      } finally {
        setLoading(false);
      }
    };

    loadDocuments();
  }, []);

  const createDocument = async (): Promise<string> => {
    const doc = await createDocumentApi("Untitled document");

    setDocuments((prev) => [
      {
        id: doc.id,
        title: doc.title,
        updatedAt: doc.updatedAt || new Date().toISOString(),
        collaborators: [currentUser],
      },
      ...prev,
    ]);

    return doc.id;
  };

  const context: DocsOutletContext = { documents, createDocument };

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/documents" className="brand">
          <span className="brand-mark">S</span>
          SyncDoc
        </Link>
        <div className="me" title={currentUser.name}>
          {currentUser.name.charAt(0)}
        </div>
      </header>

      {loading ? (
        <main className="browser">
          <p>Loading documents...</p>
        </main>
      ) : error ? (
        <main className="browser">
          <p role="alert">{error}</p>
        </main>
      ) : (
        <Outlet context={context} />
      )}
    </div>
  );
}
