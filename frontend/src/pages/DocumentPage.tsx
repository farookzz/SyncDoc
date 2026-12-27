import { Link, useOutletContext, useParams } from "react-router-dom";
import BlockEditor from "../components/editor/BlockEditor";
import { loadContent } from "../editor/documentStore";
import type { DocsOutletContext } from "../data/documents";
import "./DocumentPage.css";

export default function DocumentPage() {
  const { id } = useParams();
  const { documents } = useOutletContext<DocsOutletContext>();
  const doc = documents.find((d) => d.id === id);

  if (!doc) {
    return (
      <main className="page-wrap">
        <Link to="/documents" className="back">
          ← All documents
        </Link>
        <article className="paper">
          <p className="paper-empty">Document not found.</p>
        </article>
      </main>
    );
  }

  return (
    <main className="page-wrap">
      <Link to="/documents" className="back">
        ← All documents
      </Link>
      <span className="crumb">{doc.title}</span>
      <p className="page-note">
        Edit.
      </p>
      <BlockEditor
        key={doc.id}
        documentId={doc.id}
        initial={loadContent(doc.id)}
      />
    </main>
  );
}