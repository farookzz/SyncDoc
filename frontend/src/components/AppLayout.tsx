import { useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { currentUser, initialDocuments } from "../data/documents";
import type { DocsOutletContext, DocumentSummary } from "../data/documents";
import { isApiEnabled } from "../services/apiClient";
import {
  createDocument as createDocumentApi,
  listDocuments,
} from "../services/documentsApi";
import { clearSession, getUserLabel } from "../services/session";
import "./AppLayout.css";

export default function AppLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [documents, setDocuments] = useState<DocumentSummary[]>(
    isApiEnabled ? [] : initialDocuments
  );

  useEffect(() => {
    if (!isApiEnabled || pathname !== "/documents") return;
    let active = true;
    listDocuments()
      .then((list) => {
        if (active) setDocuments(list);
      })
      .catch((err) => console.error("Could not load documents:", err));
    return () => {
      active = false;
    };
  }, [pathname]);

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