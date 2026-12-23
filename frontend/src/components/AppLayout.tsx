import { useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { currentUser, initialDocuments } from "../data/documents";
import type { DocsOutletContext, DocumentSummary } from "../data/documents";
import "./AppLayout.css";

export default function AppLayout() {
  const [documents, setDocuments] =
    useState<DocumentSummary[]>(initialDocuments);

  const createDocument = () => {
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
      <Outlet context={context} />
    </div>
  );
}