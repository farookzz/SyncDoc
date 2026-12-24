import { Link, useOutletContext, useParams } from "react-router-dom";
import BlockRenderer from "../components/blocks/BlockRenderer";
import { getSampleDocument } from "../data/sampleDocuments";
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

  const ast = getSampleDocument(doc.id);

  return (
    <main className="page-wrap">
      <Link to="/documents" className="back">
        ← All documents
      </Link>
      <span className="crumb">{doc.title}</span>
      <p className="page-note">
        Read-only.
      </p>
      <article className="paper">
        {ast.children.length === 0 ? (
          <p className="paper-empty">This document is empty.</p>
        ) : (
          <BlockRenderer nodes={ast.children} />
        )}
      </article>
    </main>
  );
}