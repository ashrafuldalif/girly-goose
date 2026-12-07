/* Journal entry detail — content blocks, tags, related stories. */

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../utils/api.js";
import { Meta, Spinner } from "../components/ui/Ui.jsx";
import { Eyebrow, Reveal } from "../components/ramisa/Primitives.jsx";
import { formatDate } from "../utils/format.js";
import { NotFound } from "./InfoPage.jsx";

function ContentBlocks({ blocks }) {
  return (
    <div className="rm-prose">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2": return <h2 key={i} className="rm-heading-s">{b.text}</h2>;
          case "image": return (
            <Reveal key={i}><div className="rm-media" data-tone="dark" style={{ aspectRatio: "3/2" }}>
              {b.src && <img src={b.src} alt={b.alt || ""} loading="lazy" />}
            </div></Reveal>
          );
          case "list": return (
            <ul key={i} className="rm-body">
              {(b.items || []).map((it, k) => <li key={k}>{it}</li>)}
            </ul>
          );
          case "quote": return (
            <blockquote key={i} className="rm-prose__quote">
              <p className="rm-body">{b.text}</p>
            </blockquote>
          );
          default: return <p key={i} className="rm-body">{b.text}</p>;
        }
      })}
    </div>
  );
}

export default function BlogPost() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setData(null); setError(false);
    api.get(`/blog/${slug}`).then(setData).catch(() => setError(true));
  }, [slug]);

  if (error) return <NotFound />;
  if (!data) return <main id="main" className="rm-container rm-section"><Spinner /></main>;
  const { post, related } = data;

  return (
    <main id="main" className="rm-container">
      <Meta title={post.seo_title || `${post.title} | GIRLY GOOSE`} description={post.seo_description || post.excerpt} />
      <nav className="rm-crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link><span aria-hidden="true">/</span>
        <Link to="/blog">Journal</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{post.title}</span>
      </nav>
      <div className="rm-page-head">
        <Eyebrow>{post.category || "Journal"} · {formatDate(post.published_at)} · by {post.author}</Eyebrow>
        <h1 className="rm-display-l">{post.title}</h1>
        {post.excerpt && <p className="rm-body" style={{ color: "var(--text-secondary)", maxWidth: 640 }}>{post.excerpt}</p>}
        {post.tags?.length > 0 && (
          <div className="rm-active-filters">{post.tags.map((t) => <span key={t} className="rm-caption" style={{ padding: "4px 10px", border: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>{t}</span>)}</div>
        )}
      </div>

      {post.featured_image && (
        <Reveal><div className="rm-media" data-tone="dark" style={{ aspectRatio: "21/9", marginBottom: 48 }}>
          <img src={post.featured_image} alt={post.title} />
        </div></Reveal>
      )}

      <section className="rm-section" style={{ paddingTop: 0 }}>
        <ContentBlocks blocks={post.content} />
      </section>

      {related.length > 0 && (
        <section className="rm-section" style={{ paddingTop: 0 }}>
          <div className="rm-home-head"><h2 className="rm-heading-m">More from the {post.category || "journal"}</h2>
            <Link className="rm-link rm-label" to="/blog">All stories →</Link></div>
          <div className="rm-grid">
            {related.map((r) => (
              <article className="rm-card" key={r.slug}>
                <Link to={`/blog/${r.slug}`} className="rm-media rm-card__media" data-tone="dark">
                  {r.featured_image && <img src={r.featured_image} alt={r.title} loading="lazy" />}
                </Link>
                <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>{formatDate(r.published_at)}</p>
                <h3 className="rm-card__name"><Link to={`/blog/${r.slug}`}>{r.title}</Link></h3>
                <p className="rm-body-sm rm-card__material">{r.excerpt}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
