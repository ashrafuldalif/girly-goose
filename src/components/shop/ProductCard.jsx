/* Commerce-bound product card: binds the design-library card to API data
   (paisa prices, wishlist toggle, quick view, add-to-bag). */

import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ProductCard as LibraryCard } from "../ramisa/Commerce.jsx";
import { ProductDetail } from "../ramisa/Commerce.jsx";import { Modal } from "../ui/Ui.jsx";
import { useCart, useAuth, useToast } from "../../context/AppProvider.jsx";
import { api } from "../../utils/api.js";
import { money, discountPct } from "../../utils/format.js";

export function bindProduct(p) {
  const pct = discountPct(p.price, p.sale_price);
  return {
    id: p.id,
    name: p.name,
    material: p.material || p.collection || "",
    price: money(p.effective_price ?? p.price),
    image: p.images?.[0]?.url || p.image,
    hoverImage: p.hover_image ?? undefined,
    alt: p.images?.[0]?.alt || p.name,
    href: `/products/${p.slug}`,
    soldOut: p.sold_out || (p.stock === 0),
    badges: [
      (p.is_new || p.badge_new) ? { label: "NEW ARRIVAL", cls: "rm-tag--new" } : null,
      p.badge_popular ? { label: "POPULAR", cls: "rm-tag--popular" } : null,
      pct ? { label: `−${pct}%`, cls: "rm-tag--discount" } : null,
      p.sold_out ? { label: "SOLD OUT", cls: "rm-tag--soldout" } : null,
    ].filter(Boolean),
    raw: p,
  };
}

export function ProductCard({ product, compact = false }) {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const toast = useToast();
  const { user } = useAuth();
  const [wished, setWished] = useState(false);
  const [quickView, setQuickView] = useState(false);
  const [adding, setAdding] = useState(false);
  const bound = bindProduct(product);

  const toggleWish = async () => {
    if (!user) { navigate("/login?next=/collections"); return; }
    try {
      if (wished) { await api.del(`/account/wishlist/${product.id}`); setWished(false); toast.info("Removed from wishlist."); }
      else { await api.post(`/account/wishlist/${product.id}`); setWished(true); toast.success("Saved to your wishlist."); }
    } catch (e) { toast.error(e.message); }
  };

  const quickAdd = async () => {
    setAdding(true);
    try {
      const v = product.variants?.length ? product.variants.find((x) => x.stock > 0) : null;
      await addItem(product.id, v?.id ?? null, 1);
      toast.success(`${product.name} added to your bag.`);
      setQuickView(false);
    } catch (e) { toast.error(e.message); }
    finally { setAdding(false); }
  };

  return (
    <>
      <LibraryCard
        product={bound}
        compact={compact}
        wishlisted={wished}
        onWishlist={toggleWish}
        onQuickView={() => setQuickView(true)}
      />
      <Modal open={quickView} onClose={() => setQuickView(false)} title="Quick view" wide>
        <div className="rm-quickview">
          <div className="rm-media" data-tone="light">
            {product.images?.[0] && <img src={product.images[0].url} alt={product.images[0].alt || product.name} />}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
            <p className="rm-eyebrow rm-label" style={{ margin: 0 }}>{product.collection || "The collection"}</p>
            <h3 className="rm-heading-s" style={{ margin: 0 }}>{product.name}</h3>
            <span className="rm-price rm-price--lg">
              <span className="rm-price__current">{money(product.effective_price ?? product.price)}</span>
              {product.on_sale && <span className="rm-price__was">{money(product.price)}</span>}
            </span>
            <p className="rm-body-sm" style={{ color: "var(--text-secondary)", margin: 0 }}>{product.short_description}</p>
            {product.variants?.length > 1 && (
              <p className="rm-caption" style={{ color: "var(--text-muted)", margin: 0 }}>
                Multiple sizes — choose on the product page.
              </p>
            )}
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button type="button" className="rm-btn rm-btn--primary" disabled={bound.soldOut || adding} onClick={quickAdd}>
                {bound.soldOut ? "Sold out" : adding ? "Please wait…" : "Add to bag"}
              </button>
              <Link className="rm-btn rm-btn--secondary" to={bound.href} style={{ display: "inline-flex", alignItems: "center" }}>View details</Link>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
