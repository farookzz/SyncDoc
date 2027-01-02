import { useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import type { DocsOutletContext } from "../data/documents";
import { isApiEnabled } from "../services/apiClient";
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
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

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
    if (creating) return;
    setCreating(true);
    setError("");
    try {
      const id = await createDocument();
      navigate(`/documents/${id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create the document."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="browser">
      <div className="browser-head">
        <h1>Documents</h1>
        <p className="browser-sub">
          {documents.length} {documents.length === 1 ? "document" : "documents"}{" "}
          ·{" "}
          {isApiEnabled
            ? "documents created"
            : ""}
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
        <button
          type="button"
          className="new-btn"
          onClick={handleNew}
          disabled={creating}
        >
          {creating ? "Creating..." : "+ New document"}
        </button>
      </div>

      {error && (
        <div className="browser-error" role="alert">
          {error}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="empty">
          <p>
            {documents.length === 0
              ? "No documents yet."
              : "No documents found."}
          </p>
          <span>
            {documents.length === 0
              ? "Create a new document to get started."
              : "Try a different search, or create a new document."}
          </span>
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