
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { AstRoot } from "../types/ast";
import {
  getDocument,
  exportDocument,
} from "../services/documents";
import CollaborativeEditor from "../components/CollaborativeEditor";
import "./DocumentPage.css";

type DocumentLoadState =
  | {
      id: string;
      status: "success";
      title: string;
      ast: AstRoot;
    }
  | {
      id: string;
      status: "error";
      message: string;
    };

export default function DocumentPage() {
  const { id } = useParams();

  const [loadState, setLoadState] =
    useState<DocumentLoadState | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  // Load document from backend.
  useEffect(() => {
    if (!id) return;

    const documentId = id;
    let active = true;

    async function loadDocument() {
      try {
        const documentData = await getDocument(documentId);

        if (!active) return;

        setLoadState({
          id: documentId,
          status: "success",
          title: documentData.title,
          ast: documentData.content,
        });
      } catch (err) {
        if (!active) return;

        setLoadState({
          id: documentId,
          status: "error",
          message:
            err instanceof Error
              ? err.message
              : "Unable to load document.",
        });
      }
    }

    loadDocument();

    return () => {
      active = false;
    };
  }, [id]);

  // Use the result only when it belongs to the current document.
  const currentState =
    loadState?.id === id ? loadState : null;

  const loading =
    Boolean(id) &&
    (!currentState || currentState.status !== "success" &&
      currentState.status !== "error");

  const title =
    currentState?.status === "success"
      ? currentState.title
      : "Document";

  const ast =
    currentState?.status === "success"
      ? currentState.ast
      : null;

  const error =
    !id
      ? "Document ID is missing."
      : currentState?.status === "error"
        ? currentState.message
        : "";

  // Export document as downloadable HTML.
  async function handleExport() {
    if (!id || exporting) return;

    setExporting(true);
    setExportError("");

    try {
      const blob = await exportDocument(id);

      const fileUrl = URL.createObjectURL(blob);
      const link = window.document.createElement("a");

      const safeFileName =
        title.replace(/[^a-z0-9-_]/gi, "_").slice(0, 100) ||
        "document";

      link.href = fileUrl;
      link.download = `${safeFileName}.html`;

      window.document.body.appendChild(link);
      link.click();
      link.remove();

      // Release the temporary URL after the download starts.
      window.setTimeout(() => {
        URL.revokeObjectURL(fileUrl);
      }, 1000);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : "Unable to export document."
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="page-wrap">
      <Link to="/documents" className="back">
        ← All documents
      </Link>

      <span className="crumb">{title}</span>

      {loading ? (
        <article className="paper">
          <p>Loading document...</p>
        </article>
      ) : error ? (
        <article className="paper">
          <p className="paper-empty">{error}</p>
        </article>
      ) : ast && id ? (
        <>
          <div style={{ marginTop: "16px", marginBottom: "16px" }}>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
            >
              {exporting ? "Exporting..." : "Export HTML"}
            </button>

            {exportError && (
              <p style={{ color: "red" }}>
                {exportError}
              </p>
            )}
          </div>

          <article className="paper">
            <CollaborativeEditor
              documentId={id}
              initialContent={ast}
            />
          </article>
        </>
      ) : null}
    </main>
  );
}
