/* Product detail — editorial gallery with zoom, variants, stock-aware add to bag,
   specs, reviews (submit only for signed-in customers), related + frequently bought together, JSON-LD. */

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../utils/api.js";
import { Meta, JsonLd, Spinner } from "../components/ui/Ui.jsx";
import { Media, SizeOption, Disclosure, Eyebrow, TextLink } from "../components/ramisa/Primitives.jsx";
import { IconButton } from "../components/ramisa/Icons.jsx";
import { ProductCard } from "../components/shop/ProductCard.jsx";
import { useCart, useAuth, useToast } from "../context/AppProvider.jsx";
import { money, discountPct, formatDate } from "../utils/format.js";

function Stars({ rating = 0, count }) {
  return (
    <span className="rm-stars" aria-label={`Rated ${rating} out of 5 from ${count} reviews`}>
      {"★★★★★".slice(0, Math.round(rating))}<span className="rm-stars--muted" aria-hidden="true">{"★★★★★".slice(Math.round(rating))}</span>
      {count !== undefined && <span className="rm-caption" style={{ color: "var(--text-muted)", marginLeft: 8 }}>{count} review{count === 1 ? "" : "s"}</span>}
    </span>
  );
}

function ReviewForm({ productId, onDone }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.post("/account/reviews", { product_id: productId, rating, title, body });
      toast.success(res.note || "Thank you — your review is awaiting approval.");
      onDone();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };
  return (
    <form className="rm-auth__form" style={{ maxWidth: 560 }} onSubmit={submit}>
      <div className="rm-rating-input" role="group" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-pressed={rating === n} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`}>
            {n <= rating ? "★" : "☆"}
          </button>
        ))}
      </div>
      <div className="rm-field-block">
        <label htmlFor="rv-title">Title (optional)</label>
        <input id="rv-title" className="rm-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      </div>
      <div className="rm-field-block">
        <label htmlFor="rv-body">Your review</label>
        <textarea id="rv-body" className="rm-textarea" required minLength={10} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <button type="submit" className="rm-btn rm-btn--primary" disabled={busy}>{busy ? "Please wait…" : "Submit review"}</button>
      <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>Reviews are moderated before publication.</p>
    </form>
  );
}

export default function Product() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const toast = useToast();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [index, setIndex] = useState(0);
  const [variant, setVariant] = useState(null);
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [wished, setWished] = useState(false);
  const [pending, setPending] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  useEffect(() => {
    setData(null); setIndex(0); setVariant(null); setQty(1); setError(null);
    api.get(`/products/${slug}`).then(setData).catch((e) => setError(e));
  }, [slug]);

  const product = data?.product;
  const images = useMemo(() => (product?.images?.length ? product.images : [{ url: null, alt: product?.name }]), [product]);
  const current = images[index];

  const variantStock = useMemo(() => {
    if (!product) return 0;
    if (variant) return product.variants.find((v) => v.id === variant)?.stock ?? 0;
    return product.stock;
  }, [product, variant]);

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    const delta = variant ? product.variants.find((v) => v.id === variant)?.price_delta || 0 : 0;
    return (product.effective_price ?? product.price) + delta;
  }, [product, variant]);

  if (error) {
    return (
      <main className="rm-container rm-section">
        <div className="rm-feedback" role="alert">
          <h3 className="rm-feedback__title">A brief interruption.</h3>
          <p className="rm-body-sm rm-feedback__text">{error.message || "This piece could not be loaded."}</p>
          <Link className="rm-link rm-label" to="/collections">Back to the collection</Link>
        </div>
      </main>
    );
  }
  if (!product) return <main className="rm-container rm-section"><Spinner /></main>;

  const soldOut = variantStock === 0;
  const pct = discountPct(product.price, product.sale_price);
  const groupName = product.variants[0]?.name || "Size";
  const singleVariant = product.variants.length === 1 && product.variants[0].value === "One size";
  const needsVariant = product.variants.length > 0 && !singleVariant && !variant;
  const buyDisabled = soldOut || pending || needsVariant; // error prevention: no dead-end clicks

  const addToBag = async (buyNow = false) => {
    if (needsVariant) { toast.info(`Select a ${groupName.toLowerCase()} to continue.`); return; }
    setPending(true);
    try {
      await addItem(product.id, variant ?? (singleVariant ? product.variants[0]?.id : null), qty);
      toast.success(`${product.name} added to your bag.`);
      if (buyNow) navigate("/cart");
    } catch (e) { toast.error(e.message); }
    finally { setPending(false); }
  };

  const toggleWish = async () => {
    if (!user) { navigate("/login"); return; }
    try {
      if (wished) { await api.del(`/account/wishlist/${product.id}`); setWished(false); toast.info("Removed from wishlist."); }
      else { await api.post(`/account/wishlist/${product.id}`); setWished(true); toast.success("Saved to your wishlist."); }
    } catch (e) { toast.error(e.message); }
  };

  const jsonld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images.map((i) => i.url).filter(Boolean),
    description: product.short_description || product.description,
    sku: product.sku,
    material: product.material,
    brand: { "@type": "Brand", name: "GIRLY GOOSE" },
    ...(product.rating_count > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating_avg, reviewCount: product.rating_count } } : {}),
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: ((product.effective_price ?? product.price) / 100).toFixed(2),
      availability: soldOut ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    },
  };

  return (
    <main id="main" className="rm-atelier-page">
      <Meta title={product.seo_title || `${product.name} | GIRLY GOOSE`} description={product.seo_description || product.short_description} />
      <JsonLd data={jsonld} />
      <div className="rm-container">
        <nav className="rm-crumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span>
          <Link to="/collections">Collections</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <section className="rm-pdp" style={{ background: "none", padding: "32px 0" }} aria-label={product.name}>
          {/* gallery */}
          <div className="rm-pdp__gallery">
            <Media key={index} className="rm-pdp__primary" src={current?.url} alt={current?.alt || product.name} tone="light">
              <IconButton className="rm-pdp__zoom" name="search" label="Zoom image" onClick={() => setZoom(true)} />
            </Media>
            {zoom && (
              <div className="rm-overlay" onClick={() => setZoom(false)} role="dialog" aria-modal="true" aria-label={`${product.name} image`}>
                <img src={current?.url} alt={current?.alt || product.name} style={{ maxHeight: "88vh", width: "auto", maxWidth: "92vw", objectFit: "contain" }} />
              </div>
            )}
            <div className="rm-pdp__thumbs">
              {images.map((img, i) => (
                <button key={i} type="button" className="rm-thumb" aria-label={`Show image ${i + 1} of ${images.length}`}
                  aria-current={i === index} onClick={() => setIndex(i)}>
                  <Media src={img?.url} tone={i ? "dark" : "light"} />
                </button>
              ))}
              <p className="rm-body-sm rm-pdp__count">{String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}</p>
              <IconButton name="arrow" label="Next image" onClick={() => setIndex((index + 1) % images.length)} />
            </div>
          </div>

          {/* info panel */}
          <div className="rm-pdp__info">
            {product.collection && <Eyebrow>{product.collection}</Eyebrow>}
            <h1 className="rm-display-l rm-pdp__title">{product.name}</h1>
            <p className="rm-atelier-signature" aria-hidden="true">GIRLY GOOSE</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span className="rm-price rm-price--lg">
                <span className="rm-price__current">{money(unitPrice)}</span>
                {product.on_sale && <span className="rm-price__was">{money(product.price + (variant ? product.variants.find((v) => v.id === variant)?.price_delta || 0 : 0))}</span>}
                {pct && <span className="rm-price__off">−{pct}%</span>}
              </span>
              {product.rating_count > 0 && <Stars rating={product.rating_avg} count={product.rating_count} />}
              <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>SKU · {product.sku}</p>
            </div>
            <p className="rm-body rm-pdp__desc">{product.description || product.short_description}</p>
            {product.material && <Eyebrow tone="muted">{product.material}</Eyebrow>}

            {product.variants.length > 0 && !singleVariant && (
              <div className="rm-pdp__variant">
                <div className="rm-label rm-pdp__variant-head" id="rm-size-label">
                  <span>Select your {groupName.toLowerCase()}</span>
                  {product.size_guide && <button type="button" className="rm-link" style={{ background: "none", border: 0, cursor: "pointer", padding: 0 }} onClick={() => toast.info(product.size_guide)}>Size guide</button>}
                </div>
                <div className="rm-pdp__sizes" role="group" aria-labelledby="rm-size-label">
                  {product.variants.map((v) => (
                    <SizeOption key={v.id} size={v.value} selected={variant === v.id}
                      unavailable={v.stock === 0}
                      onClick={() => { setVariant(v.id); setQty(1); }} />
                  ))}
                </div>
                <p className="rm-caption rm-pdp__hint" aria-live="polite">
                  {variant ? `${groupName} ${product.variants.find((v) => v.id === variant)?.value} selected · ${variantStock} in stock` : `Select a ${groupName.toLowerCase()} to continue`}
                </p>
              </div>
            )}

            <div className="rm-pdp__actions" style={{ flexWrap: "wrap" }}>
              <button type="button" className="rm-btn rm-btn--primary" style={{ flex: "1 1 220px" }}
                disabled={buyDisabled} onClick={() => addToBag(false)}>
                {soldOut ? "Sold out" : pending ? "Please wait…" : needsVariant ? `Select a ${groupName.toLowerCase()}` : "Add to bag"}
              </button>
              <button type="button" className="rm-btn rm-btn--secondary" disabled={buyDisabled} onClick={() => addToBag(true)}>
                Buy now
              </button>
              <IconButton name="wishlist" label="Add to wishlist" pressed={wished} onClick={toggleWish} />
            </div>
            <p className="rm-label rm-pdp__stock">
              {soldOut ? "Currently out of stock" : product.shipping_note || "In stock · Complimentary insured delivery"}
            </p>

            <div style={{ borderTop: "1px solid var(--border-subtle)", marginTop: 8 }}>
              <Disclosure variant="rule" title="Materials & craftsmanship">
                <span className="rm-pre">{product.material ? `${product.material}.\n` : ""}{(product.specs || []).map((s) => `${s.label}: ${s.value}`).join("\n")}</span>
              </Disclosure>
              <Disclosure variant="rule" title="Shipping & returns">
                {product.shipping_note || "Complimentary insured delivery inside Bangladesh. Signature on receipt."} Unworn pieces may be returned within 7 days — see <Link to="/pages/shipping-returns" style={{ color: "var(--accent-precious)" }}>Shipping & returns</Link>.
              </Disclosure>
              <Disclosure variant="rule" title="Jewelry care">
                {product.care_note || "Store dry, away from other pieces. Professional cleaning twice a year, on us."}
              </Disclosure>
            </div>
          </div>
        </section>

        {/* frequently bought together */}
        {data.frequently_bought?.length > 0 && (
          <section className="rm-section" style={{ paddingTop: 0 }}>
            <Eyebrow>Frequently paired with</Eyebrow>
            <div className="rm-grid" style={{ marginTop: 24 }}>{data.frequently_bought.map((p) => <ProductCard key={p.id} product={p} compact />)}</div>
          </section>
        )}

        {/* reviews */}
        <section className="rm-section" aria-label="Reviews">
          <div className="rm-home-head">
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <Eyebrow>Real stories</Eyebrow>
              <h2 className="rm-heading-m">On this piece</h2>
            </div>
            {user
              ? <TextLink as="button" arrow={false} onClick={() => setReviewOpen(!reviewOpen)}>{reviewOpen ? "Close" : "Write a review"}</TextLink>
              : <TextLink as={Link} to="/login" arrow={false}>Sign in to review</TextLink>}
          </div>
          {reviewOpen && user && <div style={{ padding: "8px 0 24px" }}><ReviewForm productId={product.id} onDone={() => setReviewOpen(false)} /></div>}
          {data.reviews.length === 0 && <p className="rm-body-sm" style={{ color: "var(--text-muted)" }}>No reviews yet — yours could be the first.</p>}
          {data.reviews.map((r) => (
            <article className="rm-review" key={r.id}>
              <div className="rm-review__head">
                <Stars rating={r.rating} />
                {r.is_verified_purchase ? <span className="rm-badge rm-badge--verified">Verified purchase</span> : null}
                <strong>{r.author_name}</strong>
                <time style={{ color: "var(--text-muted)", fontSize: 12 }}>{formatDate(r.created_at)}</time>
              </div>
              {r.title && <strong style={{ fontWeight: 400 }}>{r.title}</strong>}
              <p>{r.body}</p>
              {r.admin_reply && <div className="rm-review__reply"><strong style={{ color: "var(--text-primary)", display: "block", marginBottom: 4 }}>From GIRLY GOOSE</strong>{r.admin_reply}</div>}
            </article>
          ))}
        </section>

        {/* related */}
        {data.related?.length > 0 && (
          <section className="rm-section" style={{ paddingTop: 0 }}>
            <div className="rm-home-head"><h2 className="rm-heading-m">You may also like</h2></div>
            <div className="rm-grid">{data.related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        )}
      </div>

      {/* mobile sticky purchase bar (Fitts: thumb-reachable primary action) */}
      <div className="rm-pdp-sticky">
        <div className="rm-pdp-sticky__info">
          <strong>{product.name}</strong>
          <span aria-live="polite">{money(unitPrice)}{variant ? ` · ${groupName} ${product.variants.find((v) => v.id === variant)?.value}` : ""}</span>
        </div>
        <button type="button" className="rm-btn rm-btn--primary" disabled={buyDisabled} onClick={() => addToBag(false)}>
          {soldOut ? "Sold out" : needsVariant ? "Select size" : pending ? "…" : "Add to bag"}
        </button>
      </div>
    </main>
  );
}
