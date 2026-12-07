/* CMS-driven info pages (about, contact, faq, policies) + 404. */

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../utils/api.js";
import { Meta, Spinner } from "../components/ui/Ui.jsx";
import { Eyebrow, Reveal } from "../components/ramisa/Primitives.jsx";
import { useSite, useToast } from "../context/AppProvider.jsx";

function ContactForm() {
  const toast = useToast();
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post("/contact", form);
      setDone(true);
      toast.success(res.note || "Message sent.");
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };
  if (done) return <div className="rm-alert rm-alert--success"><div><strong>Message received.</strong> Our concierge replies within one business day.</div></div>;
  return (
    <form className="rm-auth__form" style={{ maxWidth: 560 }} onSubmit={submit}>
      <div className="rm-field-row">
        <div className="rm-field-block"><label htmlFor="ct-name">Name</label><input id="ct-name" className="rm-input" required value={form.name} onChange={set("name")} /></div>
        <div className="rm-field-block"><label htmlFor="ct-email">Email</label><input id="ct-email" type="email" className="rm-input" required value={form.email} onChange={set("email")} /></div>
      </div>
      <div className="rm-field-row">
        <div className="rm-field-block"><label htmlFor="ct-phone">Phone (optional)</label><input id="ct-phone" className="rm-input" value={form.phone} onChange={set("phone")} /></div>
        <div className="rm-field-block"><label htmlFor="ct-subject">Subject (optional)</label><input id="ct-subject" className="rm-input" value={form.subject} onChange={set("subject")} /></div>
      </div>
      <div className="rm-field-block"><label htmlFor="ct-msg">Message</label><textarea id="ct-msg" className="rm-textarea" required minLength={10} value={form.message} onChange={set("message")} /></div>
      <button type="submit" className="rm-btn rm-btn--primary" disabled={busy} aria-busy={busy || undefined}>{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}

function Blocks({ blocks }) {
  return (
    <div className="rm-prose">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "lede": return <p key={i} className="rm-prose__lede">{b.text}</p>;
          case "h2": return <h2 key={i} className="rm-heading-s">{b.text}</h2>;
          case "p": return <p key={i} className="rm-body">{b.text}</p>;
          case "list": return (
            <ul key={i} className="rm-body">
              {(b.items || []).map((it, k) => <li key={k}>{it}</li>)}
            </ul>
          );
          case "qa": return (
            <div key={i} className="rm-prose__qa">
              <h3 className="rm-heading-s">{b.q}</h3>
              <p className="rm-body">{b.a}</p>
            </div>
          );
          case "contact": return (
            <div key={i} className="rm-alert" style={{ alignItems: "center" }}>
              <div>
                <strong>{b.email}</strong><br />{b.phone}{b.hours ? ` · ${b.hours}` : ""}
              </div>
            </div>
          );
          case "form": return <ContactForm key={i} />;
          case "image": return (
            <Reveal key={i}><div className="rm-media" data-tone="warm" style={{ aspectRatio: "4/3" }}>
              {b.src && <img src={b.src} alt={b.alt || ""} loading="lazy" />}
            </div></Reveal>
          );
          default: return null;
        }
      })}
    </div>
  );
}

export default function InfoPage() {
  const { slug } = useParams();
  const site = useSite();
  const [page, setPage] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setPage(null); setError(false);
    api.get(`/pages/${slug}`).then((d) => setPage(d.page)).catch(() => setError(true));
  }, [slug]);

  if (error) return <NotFound />;
  if (!page) return <main className="rm-container rm-section"><Spinner /></main>;

  return (
    <main id="main" className="rm-container">
      <Meta title={page.seo_title || `${page.title} | GIRLY GOOSE`} description={page.seo_description || ""} />
      <div className="rm-page-head">
        <Eyebrow>GIRLY GOOSE</Eyebrow>
        <h1 className="rm-display-l">{page.title}</h1>
      </div>
      <section className="rm-section" style={{ paddingTop: 8 }}>
        <Blocks blocks={page.blocks} />
      </section>
    </main>
  );
}

export function NotFound() {
  return (
    <main className="rm-container" style={{ minHeight: "50vh", justifyContent: "center", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 24, paddingTop: 96, paddingBottom: 96 }}>
      <Meta title="Page not found | GIRLY GOOSE" description="This page could not be found." />
      <Eyebrow>404</Eyebrow>
      <h1 className="rm-display-l">This page does not exist.</h1>
      <p className="rm-body" style={{ color: "var(--text-secondary)", maxWidth: 480 }}>The address may have changed. The collection, however, is exactly where you left it.</p>
      <Link className="rm-btn rm-btn--primary" to="/" style={{ width: "fit-content" }}>Return home</Link>
    </main>
  );
}
