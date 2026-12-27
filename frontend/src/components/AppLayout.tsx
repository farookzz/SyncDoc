import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { currentUser, initialDocuments } from "../data/documents";
import type { DocsOutletContext, DocumentSummary } from "../data/documents";
import { isApiEnabled } from "../services/apiClient";
import {
  createDocument as createDocumentApi,
  listDocuments as listDocumentsApi,
} from "../services/documentsApi";
import { clearSession, getToken, getUserLabel } from "../services/session";
import "./AppLayout.css";

export default function AppLayout() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<DocumentSummary[]>(() =>
    isApiEnabled ? [] : initialDocuments
  );

  
  useEffect(() => {
    if (!isApiEnabled || !getToken()) return;

    let active = true;
    listDocumentsApi()
      .then((docs) => {
        if (!active) return;
        const summaries: DocumentSummary[] = docs.map((d) => ({
          id: d.id,
          title: d.title,
          updatedAt: d.updatedAt || d.createdAt || new Date().toISOString(),
          collaborators: [],
        }));
        setDocuments(summaries);
      })
      .catch((err) => {
        console.error("Failed to fetch document list:", err);
      });

    return () => {
      active = false;
    };
  }, []);

  const createDocument = async (): Promise<string> => {
    if (!isApiEnabled) {
      const id = `doc-${Date.now()}`;
      setDocuments((prev) => [
        {
          id,
          title: "Untitled document",
          updatedAt: new Date().toISOString(),
          collaborators: [currentUser],
        },
        ...prev,
      ]);
      return id;
    }

    const created = await createDocumentApi("Untitled document");
    const summary: DocumentSummary = {
      id: created.id,
      title: created.title,
      updatedAt: created.updatedAt || new Date().toISOString(),
      collaborators: [],
    };
    setDocuments((prev) => [
      summary,
      ...prev.filter((d) => d.id !== summary.id),
    ]);
    return created.id;
  };

  const handleLogout = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  const label = isApiEnabled ? getUserLabel() : currentUser.name;
  const initial = (label || "U").charAt(0).toUpperCase();

  const context: DocsOutletContext = { documents, createDocument };

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/documents" className="brand">
          <span className="brand-mark">S</span>
          SyncDoc
        </Link>
        <div className="topbar-right">
          {isApiEnabled && (
            <button type="button" className="logout-btn" onClick={handleLogout}>
              Log out
            </button>
          )}
          <div className="me" title={label}>
            {initial}
          </div>
        </div>
      </header>
      <Outlet context={context} />
    </div>
  );
}