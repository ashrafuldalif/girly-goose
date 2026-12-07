/* Homepage section renderer — the CMS decides order/content; components stay pure design. */

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Reveal, Eyebrow, TextLink } from "../ramisa/Primitives.jsx";
import { EditorialStory, CraftsmanshipStory, Marquee } from "../ramisa/Story.jsx";
import { Newsletter, Testimonial } from "../ramisa/Brand.jsx";
import { CollectionGrid } from "../ramisa/Commerce.jsx";
import { ScrollHero } from "./ScrollHero.jsx";
import { ProductCard } from "../shop/ProductCard.jsx";
import { useSite, useToast } from "../../context/AppProvider.jsx";
import { api } from "../../utils/api.js";

function Grid({ products, columns = 3 }) {
  return (
    <div className="rm-grid" style={columns === 4 ? { gridTemplateColumns: "repeat(4, minmax(0,1fr))" } : undefined}>
      {products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}

function CollectionSection({ section, products }) {
  return (
    <section className="rm-section rm-container">
      <div className="rm-home-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {section.eyebrow && <Eyebrow>{section.eyebrow}</Eyebrow>}
          <h2 className="rm-display-l rm-pre">{section.title}</h2>
        </div>
        {section.cta_label && <TextLink as={Link} to={section.cta_href || "/collections"}>{section.cta_label}</TextLink>}
      </div>
      {products?.length ? <Reveal><Grid products={products} columns={section.config?.columns} /></Reveal> : (
        <div className="rm-feedback"><h3 className="rm-feedback__title">Nothing here, just yet.</h3><p className="rm-body-sm rm-feedback__text">Pieces will appear once the collection is published.</p></div>
      )}
    </section>
  );
}

function FlashSaleSection({ section, products }) {
  const [now, setNow] = useState(Date.now());
  const endsAt = products?.find((p) => p.sale_ends_at)?.sale_ends_at;
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const end = endsAt ? new Date(endsAt).getTime() : null;
  const left = end ? Math.max(0, end - now) : 0;
  const h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000), s = Math.floor((left % 60000) / 1000);
  return (
    <section className="rm-section rm-container">
      <div className="rm-home-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {section.eyebrow && <Eyebrow>{section.eyebrow}</Eyebrow>}
          <h2 className="rm-display-l rm-pre">{section.title}</h2>
        </div>
        {end && left > 0 && (
          <div className="rm-countdown" role="timer" aria-label="Sale ends in">
            {[["HRS", h], ["MIN", m], ["SEC", s]].map(([label, val]) => (
              <div className="rm-countdown__cell" key={label}>
                <strong>{String(val).padStart(2, "0")}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {products?.length
        ? <Reveal><Grid products={products} /></Reveal>
        : <div className="rm-feedback"><h3 className="rm-feedback__title">The hour has passed.</h3><p className="rm-body-sm rm-feedback__text">Flash prices return — watch the private view.</p></div>}
    </section>
  );
}

function TestimonialSection({ testimonials }) {
  const [index, setIndex] = useState(0);
  const t = testimonials?.[index];
  if (!t) return null;
  return (
    <section className="rm-container rm-section">
      <Reveal>
        <Testimonial
          quotation={t.quotation}
          name={t.name}
          verified={!!t.is_verified_purchase}
          template={false}
          index={index + 1}
          total={testimonials.length}
          onPrev={() => setIndex((index - 1 + testimonials.length) % testimonials.length)}
          onNext={() => setIndex((index + 1) % testimonials.length)}
        />
      </Reveal>
    </section>
  );
}

function BrandsSection({ section, brands }) {
  return (
    <section className="rm-section rm-container">
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
        {section.eyebrow && <Eyebrow>{section.eyebrow}</Eyebrow>}
        <h2 className="rm-display-l rm-pre">{section.title}</h2>
      </div>
      <div className="rm-brands">
        {brands?.map((b) => (
          <Reveal key={b.slug}><Link className="rm-brand-card" to={`/collections?brand=${b.slug}`}>
            <h3>{b.name}</h3>
            <p>{b.description}</p>
            <span className="rm-label" style={{ color: "var(--accent-precious)" }}>Explore the house →</span>
          </Link></Reveal>
        ))}
      </div>
    </section>
  );
}

function NewsletterSection({ section }) {
  const toast = useToast();
  const subscribe = async (email) => {
    await api.post("/newsletter", { email, source: "home_footer" });
    toast.success("You are part of the private view.");
    return true;
  };
  return (
    <section className="rm-section rm-container" id="newsletter">
      <Reveal>
        <Newsletter
          eyebrow={section.eyebrow || "The private view"}
          headline={section.title || "Be part of\nsomething rare."}
          supportingText={section.body}
          onSubscribe={subscribe}
          privacyHref="/pages/privacy"
        />
      </Reveal>
    </section>
  );
}

function BannerStrip({ banner }) {
  return (
    <section className="rm-banner-strip">
      <div className="rm-media" data-tone={banner.tone || "dark"}>
        <img src={banner.image_mobile || banner.image} alt={banner.title} loading="lazy" />
      </div>
      <div className="rm-banner-strip__copy">
        {banner.eyebrow && <Eyebrow>{banner.eyebrow}</Eyebrow>}
        <h2 className="rm-heading-m">{banner.title}</h2>
        {banner.link_label && <TextLink as={Link} to={banner.link_href || "/collections"}>{banner.link_label}</TextLink>}
      </div>
    </section>
  );
}

export function HomeSection({ section, data }) {
  switch (section.key) {
    case "hero": return <ScrollHero section={section} banners={data.hero_banners} />;
    case "banner": {
      const b = data.hero_banners?.find((x) => x.placement === "home_strip") || data.hero_banners?.[0];
      return b ? <BannerStrip banner={b} /> : null;
    }
    case "marquee": return <Marquee message={section.config?.message} speed={section.config?.speed} />;
    case "collection": return <CollectionSection section={section} products={data.product_sets?.featured} />;
    case "new_arrivals": return <CollectionSection section={section} products={data.product_sets?.new} />;
    case "best_sellers": return <CollectionSection section={section} products={data.product_sets?.best_sellers} />;
    case "flash_sale": return <FlashSaleSection section={section} products={data.product_sets?.on_sale} />;
    case "editorial": return (
      <section className="rm-section rm-container">
        <Reveal><EditorialStory layout={section.layout} eyebrow={section.eyebrow} headline={section.title} body={section.body} ctaLabel={section.cta_label} ctaHref={section.cta_href} image={section.image} imageAlt={section.title} tone={section.tone} /></Reveal>
      </section>
    );
    case "craft": return (
      <section className="rm-section rm-container">
        <Reveal><CraftsmanshipStory eyebrow={section.eyebrow} headline={section.title} body={section.body} ctaLabel={section.cta_label} ctaHref={section.cta_href} image={section.image} imageAlt={section.title} /></Reveal>
      </section>
    );
    case "testimonials": return <TestimonialSection testimonials={data.testimonials} />;
    case "brands": return <BrandsSection section={section} brands={data.brands} />;
    case "newsletter": return <NewsletterSection section={section} />;
    default: return null;
  }
}
