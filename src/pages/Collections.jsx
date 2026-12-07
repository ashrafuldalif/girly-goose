/* Collections / product listing — filters (category, price, brand, availability, sale),
   sort, pagination, result count; everything is URL-driven so filters are shareable. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, qs } from "../utils/api.js";
import { Meta, Pagination, Spinner } from "../components/ui/Ui.jsx";
import { ProductCard } from "../components/shop/ProductCard.jsx";
import { Eyebrow } from "../components/ramisa/Primitives.jsx";
import { Glyph } from "../components/ramisa/Icons.jsx";
import { money } from "../utils/format.js";

const SORTS = [
  ["featured", "Featured"],
  ["newest", "Newest"],
  ["price_asc", "Price ↑"],
  ["price_desc", "Price ↓"],
  ["rating", "Highest rated"],
  ["popular", "Most loved"],
];

export default function Collections() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const topRef = useRef(null);

  const state = useMemo(() => ({
    category: params.get("category") || "",
    brand: params.get("brand") || "",
    collection: params.get("collection") || "",
    q: params.get("q") || "",
    min: params.get("min") || "",
    max: params.get("max") || "",
    on_sale: params.get("on_sale") || "",
    in_stock: params.get("in_stock") || "",
    sort: params.get("sort") || "featured",
    page: parseInt(params.get("page") || "1", 10),
  }), [params]);

  const setParam = useCallback((key, value) => {
    const next = new URLSearchParams(params);
    if (value === "" || value === null || value === undefined) next.delete(key);
    else next.set(key, String(value));
    if (!["page", "sort"].includes(key)) next.delete("page");
    setParams(next, { replace: false });
  }, [params, setParams]);

  useEffect(() => {
    api.get("/categories").then((d) => setCategories(d.categories)).catch(() => {});
    api.get("/brands").then((d) => setBrands(d.brands)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true); setError(false);
    api.get(`/products${qs({ ...state, limit: 12 })}`)
      .then((d) => setData(d))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [state]);

  const activeCat = categories.find((c) => c.slug === state.category);
  const activeBrand = brands.find((b) => b.slug === state.brand);
  const heading = state.q
    ? `“${state.q}”`
    : activeCat ? activeCat.name
    : activeBrand ? activeBrand.name
    : state.collection || "All jewelry";
  const priceMax = 500000;

  const activeFilters = [
    state.category && { label: activeCat?.name || state.category, clear: () => setParam("category", "") },
    state.brand && { label: activeBrand?.name || state.brand, clear: () => setParam("brand", "") },
    state.collection && { label: state.collection, clear: () => setParam("collection", "") },
    state.q && { label: `“${state.q}”`, clear: () => setParam("q", "") },
    state.min && { label: `From ${money(+state.min * 100)}`, clear: () => setParam("min", "") },
    state.max && { label: `To ${money(+state.max * 100)}`, clear: () => setParam("max", "") },
    state.on_sale === "1" && { label: "On sale", clear: () => setParam("on_sale", "") },
    state.in_stock === "1" && { label: "In stock", clear: () => setParam("in_stock", "") },
  ].filter(Boolean);

  const filtersPanel = (
    <aside className={`rm-filters ${filtersOpen ? "is-open" : ""}`} aria-label="Filters">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Eyebrow tone="primary">Refine</Eyebrow>
        <button type="button" className="rm-filters__close rm-link rm-label" onClick={() => setFiltersOpen(false)} style={{ background: "none", border: 0, cursor: "pointer" }}>Close</button>
      </div>
      <div className="rm-filters__group">
        <h3>Category</h3>
        <div className="rm-filters__list">
          <button type="button" className="rm-filters__link" aria-pressed={!state.category} onClick={() => setParam("category", "")}>All jewelry</button>
          {categories.map((c) => (
            <button key={c.slug} type="button" className="rm-filters__link" aria-pressed={state.category === c.slug}
              onClick={() => { setParam("category", state.category === c.slug ? "" : c.slug); setFiltersOpen(false); }}>
              {c.name}
            </button>
          ))}
        </div>
      </div>
      <div className="rm-filters__group">
        <h3>House</h3>
        <div className="rm-filters__list">
          {brands.map((b) => (
            <button key={b.slug} type="button" className="rm-filters__link" aria-pressed={state.brand === b.slug}
              onClick={() => { setParam("brand", state.brand === b.slug ? "" : b.slug); setFiltersOpen(false); }}>
              {b.name}
            </button>
          ))}
        </div>
      </div>
      <div className="rm-filters__group">
        <h3>Price (৳)</h3>
        <div className="rm-price-filter">
          <input type="number" min="0" placeholder="From" value={state.min} aria-label="Minimum price"
            onChange={(e) => setParam("min", e.target.value)} />
          <span aria-hidden="true">—</span>
          <input type="number" min="0" max={priceMax} placeholder="To" value={state.max} aria-label="Maximum price"
            onChange={(e) => setParam("max", e.target.value)} />
        </div>
      </div>
      <div className="rm-filters__group">
        <h3>Availability</h3>
        <label className="rm-check"><input type="checkbox" checked={state.in_stock === "1"} onChange={(e) => setParam("in_stock", e.target.checked ? "1" : "")} /> In stock only</label>
        <label className="rm-check"><input type="checkbox" checked={state.on_sale === "1"} onChange={(e) => setParam("on_sale", e.target.checked ? "1" : "")} /> On sale</label>
      </div>
      <button type="button" className="rm-btn rm-btn--primary rm-filters__close" onClick={() => setFiltersOpen(false)}>Show results</button>
    </aside>
  );

  return (
    <main className="rm-browse" id="main">
      <Meta title={`${heading} | GIRLY GOOSE`} description={activeCat?.description || "Discover the GIRLY GOOSE collection — exceptional stones, singular expressions."} />
      <div className="rm-container" ref={topRef}>
        <div className="rm-page-head rm-page-head--split">
          <div>
            <Eyebrow>{state.collection ? "Collection" : activeCat ? "Category" : "The collection"}</Eyebrow>
            <h1 className="rm-display-l">{heading}</h1>
            {activeCat?.description && <p className="rm-body">{activeCat.description}</p>}
          </div>
        </div>
        <div className="rm-toolbar">
          <p className="rm-body-sm rm-toolbar__count" aria-live="polite">
            {loading ? "Loading…" : `${data?.total ?? 0} object${data?.total === 1 ? "" : "s"}`}
          </p>
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <button type="button" className="rm-toolbar__tools rm-label" aria-haspopup="dialog" onClick={() => setFiltersOpen(true)}>
              <Glyph name="filter" /> <span>Filter</span>
            </button>
            <label className="rm-sr" htmlFor="rm-sort">Sort</label>
            <select id="rm-sort" className="rm-sort-select" value={state.sort} onChange={(e) => setParam("sort", e.target.value)}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
        {activeFilters.length > 0 && (
          <div className="rm-active-filters" style={{ marginTop: 16 }}>
            {activeFilters.map((f) => (
              <button key={f.label} type="button" onClick={f.clear}>{f.label} ✕</button>
            ))}
            <button type="button" onClick={() => setParams({}, { replace: false })}>Clear all</button>
          </div>
        )}
        <div className="rm-shop">
          {filtersPanel}
          <div>
            {loading && <div className="rm-grid" aria-hidden="true">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="rm-skeleton rm-skeleton--media" />)}</div>}
            {!loading && error && (
              <div className="rm-feedback" role="alert"><h3 className="rm-feedback__title">A brief interruption.</h3>
                <p className="rm-body-sm rm-feedback__text">The collection could not be loaded. <button type="button" className="rm-link" onClick={() => window.location.reload()}>Try again</button></p></div>
            )}
            {!loading && !error && data?.products.length === 0 && (
              <div className="rm-feedback"><h3 className="rm-feedback__title">Nothing, just yet.</h3>
                <p className="rm-body-sm rm-feedback__text">Try removing a filter to discover more.</p>
                <button type="button" className="rm-link rm-label" style={{ background: "none", border: 0, cursor: "pointer", color: "var(--accent-precious)" }} onClick={() => setParams({})}>Clear filters</button></div>
            )}
            {!loading && !error && data?.products.length > 0 && (
              <>
                <div className="rm-grid">{data.products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
                <div className="rm-load-more">
                  <Pagination page={data.page} pages={data.pages} onGo={(n) => { setParam("page", n > 1 ? n : ""); topRef.current?.scrollIntoView({ behavior: "smooth" }); }} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
