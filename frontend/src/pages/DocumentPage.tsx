import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import BlockEditor from "../components/editor/BlockEditor";
import CollabEditor from "../components/editor/CollabEditor";
import { isCollabEnabled } from "../collab/collabClient";
import { loadContent } from "../editor/documentStore";
import { isApiEnabled } from "../services/apiClient";
import { getDocument } from "../services/documentsApi";
import { useAutosave } from "../services/useAutosave";
import type { DocsOutletContext } from "../data/documents";
import type { BlockNode, DocumentData } from "../types/ast";
import "./DocumentPage.css";

function BackLink() {
  return (
    <Link to="/documents" className="back">
      ← All documents
    </Link>
  );
}

function DemoDocument() {
  const { id } = useParams();
  const { documents } = useOutletContext<DocsOutletContext>();
  const doc = documents.find((d) => d.id === id);

  if (!doc) {
    return (
      <main className="page-wrap">
        <BackLink />
        <article className="paper">
          <p className="paper-empty">Document not found.</p>
        </article>
      </main>
    );
  }

  return (
    <main className="page-wrap">
      <BackLink />
      <span className="crumb">{doc.title}</span>
      <p className="page-note">
      {isCollabEnabled && "Live editing is on."}
       </p>
      <BlockEditor
        key={doc.id}
        documentId={doc.id}
        initial={loadContent(doc.id)}
      />
    </main>
  );
}

function ApiEditor({ doc }: { doc: DocumentData }) {
  const [title, setTitle] = useState(doc.title);
  const [blocks, setBlocks] = useState<BlockNode[] | null>(null);

  const savedTitle = title.trim() || "Untitled document";
  const { status, error } = useAutosave(doc.id, savedTitle, blocks);

  const saveLabel =
    status === "saving"
      ? "Saving..."
      : status === "saved"
        ? "All changes saved"
        : status === "error"
          ? `Not saved: ${error}`
          : "";

  return (
    <>
      <input
        className="title-input"
        value={title}
        maxLength={100}
        placeholder="Untitled document"
        aria-label="Document title"
        onChange={(e) => setTitle(e.target.value)}
      />
      <p className="page-note">
        {isCollabEnabled
          ? "Live editing is on. Changes sync with everyone who opens this document."
          : "The live server is not configured, so editing is not shared."}{" "}
        <span className={`save-${status}`}>{saveLabel}</span>
      </p>
      {isCollabEnabled ? (
        <CollabEditor
          key={doc.id}
          documentId={doc.id}
          initial={doc.content}
          onBlocks={setBlocks}
        />
      ) : (
        <BlockEditor
          key={doc.id}
          documentId={doc.id}
          initial={doc.content}
          onBlocks={setBlocks}
        />
      )}
    </>
  );
}

function ApiDocument() {
  const { id } = useParams();
  const [doc, setDoc] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError("");
    setDoc(null);
    getDocument(id)
      .then((d) => {
        if (active) setDoc(d);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load the document."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <main className="page-wrap">
      <BackLink />
      {loading && <p className="page-note">Loading document...</p>}
      {error && (
        <article className="paper">
          <p className="paper-empty" role="alert">
            {error}
          </p>
        </article>
      )}
      {doc && <ApiEditor key={doc.id} doc={doc} />}
    </main>
  );
}

export default function DocumentPage() {
  return isApiEnabled ? <ApiDocument /> : <DemoDocument />;
}