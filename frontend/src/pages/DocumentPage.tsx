
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { AstRoot } from "../types/ast";
import {
  getDocument,
  exportDocument,
} from "../services/documents";
import CollaborativeEditor from "../components/CollaborativeEditor";
import "./DocumentPage.css";

export default function DocumentPage() {
  const { id } = useParams();

  const [ast, setAst] = useState<AstRoot | null>(null);
  const [title, setTitle] = useState("Document");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  // Load document from backend.
  useEffect(() => {
    if (!id) {
      setError("Document ID is missing.");
      setLoading(false);
      return;
    }

    let active = true;

    async function loadDocument() {
      try {
        const documentData = await getDocument(id!);

        if (!active) return;

        setTitle(documentData.title);
        setAst(documentData.content);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load document."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDocument();

    return () => {
      active = false;
    };
  }, [id]);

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
