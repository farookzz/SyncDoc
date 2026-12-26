import { Link, useOutletContext, useParams } from "react-router-dom";
import type { DocsOutletContext } from "../data/documents";

export default function EditorPlaceholder() {
  const { id } = useParams();
  const { documents } = useOutletContext<DocsOutletContext>();
  const doc = documents.find((d) => d.id === id);

  return (
    <main className="editor-ph">
      <Link to="/documents" className="back">
        ← All documents
      </Link>
      <h1>{doc ? doc.title : "Document not found"}</h1>
    </main>
  );
}