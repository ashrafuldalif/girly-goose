import { useState } from "react";
import { IconButton, Glyph } from "./Icons.jsx";
import { Button, Disclosure, Eyebrow, Media, SizeOption, TextLink, cx, bendProps } from "./Primitives.jsx";

/* product: { id, name, material, price, image, hoverImage, alt, href, soldOut } */

export function ProductCard({ product, state, compact = false, wishlisted, onWishlist, onQuickView }) {
  const soldOut = product.soldOut || state === "soldout";
  return (
    <article className={cx("rm-card", compact && "rm-card--compact")} data-state={state} data-soldout={soldOut || undefined}>
      <Media className="rm-card__media rm-bend" src={product.image} alt={product.alt} tone="light" {...bendProps}>
        {product.hoverImage !== null && (
          <Media className="rm-media__alt" src={product.hoverImage} tone="dark" aria-hidden="true" />
        )}
        {(product.badges?.length || product.soldOut) && (
          <div className="rm-card__tags">
            {product.soldOut
              ? <span className="rm-tag rm-tag--soldout">SOLD OUT</span>
              : (product.badges || []).map((b) => <span key={b.label} className={`rm-tag ${b.cls}`}>{b.label}</span>)}
          </div>
        )}
        <IconButton className="rm-card__wish" name="wishlist" label={`Add ${product.name} to wishlist`}
          data-tip={wishlisted ? "Saved to your wishlist — click to remove" : "Save to your wishlist"} data-tip-down
          pressed={!!wishlisted} onClick={() => onWishlist?.(product)} />
        {!compact && !soldOut && (
          <Button emphasis="primary" className="rm-card__quick" onClick={() => onQuickView?.(product)}>Quick view</Button>
        )}
      </Media>
      <div className="rm-card__body">
        <h3 className="rm-card__name"><a href={product.href || "#"}>{product.name}</a></h3>
        <p className="rm-card__material">{product.material}</p>
        <p className="rm-card__price">{product.price}</p>
        {!compact && product.note && <p className="rm-label rm-card__note">{product.note}</p>}
      </div>
    </article>
  );
}

export const ProductCardCompact = (props) => <ProductCard {...props} compact />;

export function CollectionToolbar({ collection = "The signature collection", count = "12 objects", sort = "Featured", onOpenFilters }) {
  return (
    <div className="rm-toolbar">
      <Eyebrow tone="primary">{collection}</Eyebrow>
      <p className="rm-body-sm rm-toolbar__count">{count}</p>
      <button type="button" className="rm-toolbar__tools rm-label" onClick={onOpenFilters} aria-haspopup="dialog">
        <Glyph name="filter" /> <span>Filter</span> <span aria-hidden="true">/</span> <span>Sort: {sort}</span>
      </button>
    </div>
  );
}

/** 4 columns >=1600, 3 >=1024, 2 below (gap 16). Bind `products` to commerce data. */
export function CollectionGrid({ products, ...cardProps }) {
  return (
    <div className="rm-grid">
      {products.map((p) => <ProductCard key={p.id} product={p} {...cardProps} />)}
    </div>
  );
}

const FEEDBACK = {
  loading: { title: "A moment of anticipation.", text: "Loading the collection…" },
  empty: { title: "Nothing, just yet.", text: "Try removing a filter to discover more.", action: "Clear filters" },
  error: { title: "A brief interruption.", text: "The collection could not be loaded.", action: "Try again" },
};

/** Bind `state` to the real request state; never show fake loaded content after a failure. */
export function CollectionFeedback({ state = "loading", onAction }) {
  const f = FEEDBACK[state];
  return (
    <div className="rm-feedback" role={state === "error" ? "alert" : "status"} aria-live="polite">
      <h3 className="rm-feedback__title">{f.title}</h3>
      <p className="rm-body-sm rm-feedback__text">{f.text}</p>
      {f.action && <TextLink as="button" onClick={onAction}>{f.action}</TextLink>}
    </div>
  );
}

/** 390px viewport, 2 columns, 24px margins, 16px gap. Filters should open a focus-managed sheet. */
export function CollectionGridMobile({ title = "Signature pieces", products, onOpenFilters }) {
  return (
    <section className="rm-collection-m" aria-label={title}>
      <h2 className="rm-heading-m rm-collection-m__title">{title}</h2>
      <div className="rm-collection-m__tools rm-label">
        <button type="button" onClick={onOpenFilters}>Filter +</button>
        <button type="button">Featured ↓</button>
      </div>
      <div className="rm-collection-m__grid">
        {products.map((p) => <ProductCardCompact key={p.id} product={p} />)}
      </div>
    </section>
  );
}

/**
 * Product detail (desktop 2-up, stacks under 900px; `compact` forces the 390px layout).
 * Add to bag stays disabled until a valid variant is chosen and while `pending`.
 */
export function ProductDetail({ product, compact = false, pending = false, onAddToBag, onWishlist }) {
  const [index, setIndex] = useState(0);
  const [size, setSize] = useState(product.defaultSize ?? null);
  const [wished, setWished] = useState(false);
  const images = product.images?.length ? product.images : [{ src: undefined, tone: "light" }, { src: undefined, tone: "dark" }];
  const pad = (n) => String(n).padStart(2, "0");
  return (
    <section className={cx("rm-pdp", compact && "is-compact")} aria-label={product.name}>
      <div className="rm-pdp__gallery">
        <Media className="rm-pdp__primary" src={images[index].src} alt={images[index].alt || product.name} tone={images[index].tone || "light"}>
          <IconButton className="rm-pdp__zoom" name="search" label="Zoom image" />
        </Media>
        <div className="rm-pdp__thumbs">
          {images.map((img, i) => (
            <button key={i} type="button" className="rm-thumb" aria-label={`Show image ${i + 1} of ${images.length}`}
              aria-current={i === index} onClick={() => setIndex(i)}>
              <Media src={img.src} tone={img.tone || (i ? "dark" : "light")} />
            </button>
          ))}
          <p className="rm-body-sm rm-pdp__count">{pad(index + 1)} / {pad(images.length)}</p>
          <IconButton name="arrow" label="Next image" onClick={() => setIndex((index + 1) % images.length)} />
        </div>
      </div>

      <div className="rm-pdp__info">
        <Eyebrow>{product.collection}</Eyebrow>
        <h2 className="rm-display-l rm-pdp__title">{product.name}</h2>
        <p className="rm-body rm-pdp__price">{product.price}</p>
        <p className="rm-body rm-pdp__desc">{product.description}</p>
        <Eyebrow>{product.material}</Eyebrow>

        <div className="rm-pdp__variant">
          <div className="rm-label rm-pdp__variant-head" id="rm-size-label">
            <span>Select your size</span><a href={product.sizeGuideHref || "#"}>Size guide ↗</a>
          </div>
          <div className="rm-pdp__sizes" role="group" aria-labelledby="rm-size-label">
            {product.sizes.map((s) => (
              <SizeOption key={s.size} size={s.size} selected={size === s.size} unavailable={!s.available}
                onClick={() => setSize(s.size)} />
            ))}
          </div>
          <p className="rm-caption rm-pdp__hint" aria-live="polite">
            {size ? `Size ${size} selected · availability from inventory` : "Select a size to continue"}
          </p>
        </div>

        <div className="rm-pdp__actions">
          <Button disabled={!size} loading={pending} loadingLabel="Please wait…"
            onClick={() => onAddToBag?.({ productId: product.id, size })}>Add to bag</Button>
          <IconButton name="wishlist" label="Add to wishlist" pressed={wished}
            onClick={() => { setWished(!wished); onWishlist?.(product, !wished); }} />
        </div>
        <p className="rm-label rm-pdp__stock">{product.stock || "In stock · Complimentary delivery"}</p>

        {(product.details || []).map((d) => (
          <Disclosure key={d.title} variant="rule" title={d.title}>{d.body}</Disclosure>
        ))}
      </div>
    </section>
  );
}
