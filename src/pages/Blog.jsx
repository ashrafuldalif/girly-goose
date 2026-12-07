/* Journal (blog) listing — category filter, search, featured images, related posts. */

import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, qs } from "../utils/api.js";
import { Meta, Pagination } from "../components/ui/Ui.jsx";
import { Eyebrow, bendProps } from "../components/ramisa/Primitives.jsx";
import { formatDate } from "../utils/format.js";

export default function Blog() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(params.get("q") || "");
  const category = params.get("category") || "";
  const page = parseInt(params.get("page") || "1", 10);

  const setParam = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, String(v)); else next.delete(k);
    if (k !== "page") next.delete("page");
    setParams(next);
  };

  useEffect(() => {
    setLoading(true);
    api.get(`/blog${qs({ category, q: params.get("q") || "", page, limit: 9 })}`)
      .then(setData).catch(() => setData({ posts: [], total: 0, pages: 1, categories: [] }))
      .finally(() => setLoading(false));
  }, [category, page, params]);

  const submitSearch = (e) => { e.preventDefault(); setParam("q", query.trim()); };

  return (
    <main id="main" className="rm-container">
      <Meta title="Journal | GIRLY GOOSE" description="Stories, craft notes and chapters from the world of GIRLY GOOSE." />
      <div className="rm-page-head rm-page-head--split">
        <div>
          <Eyebrow>The journal</Eyebrow>
          <h1 className="rm-display-l">Stories from the atelier.</h1>
          <p className="rm-body" style={{ color: "var(--text-secondary)", maxWidth: 640 }}>
            Craft notes, material studies and the occasional chapter — written by the people who make the pieces.
          </p>
        </div>
      </div>

      <div className="rm-toolbar">
        <div className="rm-active-filters">
          {[""].concat((data?.categories || []).map((c) => c.category)).map((cat) => (
            <button key={cat || "all"} type="button" aria-pressed={category === cat}
              onClick={() => setParam("category", cat)} style={category === cat ? { borderColor: "var(--accent-precious)", color: "var(--accent-precious)" } : undefined}>
              {cat || "All stories"}
            </button>
          ))}
        </div>
        <form className="rm-coupon-form" onSubmit={submitSearch} style={{ maxWidth: 320 }}>
          <label className="rm-sr" htmlFor="blog-search">Search the journal</label>
          <input id="blog-search" placeholder="Search stories…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="submit" className="rm-btn rm-btn--secondary" style={{ minWidth: 0, height: 48, padding: "0 18px" }}>Search</button>
        </form>
      </div>

      {loading ? (
        <div className="rm-grid" aria-hidden="true">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="rm-skeleton rm-skeleton--media" />)}</div>
      ) : data.posts.length === 0 ? (
        <div className="rm-feedback"><h3 className="rm-feedback__title">No stories, just yet.</h3>
          <p className="rm-body-sm rm-feedback__text">New chapters are being written — check back soon.</p></div>
      ) : (
        <>
          <div className="rm-grid" style={{ marginBottom: 32 }}>
            {data.posts.map((p) => (
              <article className="rm-card" key={p.slug}>
                <Link to={`/blog/${p.slug}`} className="rm-media rm-card__media rm-bend" data-tone="dark" {...bendProps}>
                  {p.featured_image && <img src={p.featured_image} alt={p.title} loading="lazy" />}
                </Link>
                <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>
                  {p.category || "Journal"} · {formatDate(p.published_at)}
                </p>
                <h3 className="rm-card__name"><Link to={`/blog/${p.slug}`}>{p.title}</Link></h3>
                <p className="rm-body-sm rm-card__material">{p.excerpt}</p>
                <p className="rm-body-sm rm-card__price" style={{ color: "var(--text-muted)" }}>By {p.author}</p>
              </article>
            ))}
          </div>
          <div className="rm-load-more">
            <Pagination page={data.page} pages={data.pages} onGo={(n) => setParam("page", n > 1 ? n : "")} />
          </div>
        </>
      )}
    </main>
  );
}
