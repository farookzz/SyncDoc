import { useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import type { DocsOutletContext } from "../data/documents";
import "./DocumentBrowser.css";

type Sort = "recent" | "name";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function DocumentBrowser() {
  const { documents, createDocument } = useOutletContext<DocsOutletContext>();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recent");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents
      .filter((d) => q === "" || d.title.toLowerCase().includes(q))
      .sort((a, b) => {
        const byField =
          sort === "name"
            ? a.title.localeCompare(b.title)
            : b.updatedAt.localeCompare(a.updatedAt);
        return byField || a.id.localeCompare(b.id);
      });
  }, [documents, query, sort]);
const handleNew = async () => {
  try {
    const id = await createDocument();
    navigate(`/documents/${id}`);
  } catch (error) {
    console.error("Failed to create document:", error);
    alert(
      error instanceof Error ? error.message : "Unable to create document"
    );
  }
};

  return (
    <main className="browser">
      <div className="browser-head">
        <h1>Documents</h1>
        <p className="browser-sub">
          {documents.length} {documents.length === 1 ? "document" : "documents"}{" "}
        </p>
      </div>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search documents"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search documents"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          aria-label="Sort documents"
        >
          <option value="recent">Recently edited</option>
          <option value="name">Name (A to Z)</option>
        </select>
        <button type="button" className="new-btn" onClick={handleNew}>
          + New document
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <p>No documents found.</p>
          <span>Try a different search, or create a new document.</span>
        </div>
      ) : (
        <div className="doc-grid">
          {visible.map((d) => (
            <Link key={d.id} to={`/documents/${d.id}`} className="doc-card">
              <div className="doc-preview" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="doc-body">
                <h2 className="doc-title">{d.title}</h2>
                <div className="doc-meta">
                  <span>{formatDate(d.updatedAt)}</span>
                  <div className="avatars">
                    {d.collaborators.slice(0, 3).map((c) => (
                      <span
                        key={c.name}
                        className="avatar"
                        style={{ background: c.color }}
                        title={c.name}
                      >
                        {c.name.charAt(0)}
                      </span>
                    ))}
                    {d.collaborators.length > 3 && (
                      <span className="avatar avatar-more">
                        +{d.collaborators.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}