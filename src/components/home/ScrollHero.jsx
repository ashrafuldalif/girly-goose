/* Editorial opener in the hellomonday manner: a small caption, an oversized
   serif headline, a great deal of air, then one large unbordered image.
   CMS-driven: headline/support come from the hero timeline, imagery from
   config.images/poster (or the hero banners). */

import { useMemo } from "react";
import { Link } from "react-router-dom";
import { TextLink, bendProps } from "../ramisa/Primitives.jsx";
import { useSite } from "../../context/AppProvider.jsx";

export function ScrollHero({ section, banners }) {
  const config = section.config || {};
  const settings = useSite();
  const brand = settings?.settings?.["brand.name"] || "GIRLY GOOSE";

  const images = useMemo(() => {
    if (config.images?.length) return config.images;
    if (banners?.length) return banners.map((b) => b.image);
    return ["/media/jewelry/ring-box.jpg"];
  }, [config.images, banners]);

  const scenes = useMemo(() => (config.timeline?.length ? config.timeline : [
    { headline: "Where light becomes eternal.", support: "Exceptional stones. Singular expressions." },
  ]), [config.timeline]);

  const hero = scenes[0] || {};
  const poster = config.poster || images[0];
  const headline = hero.headline || section.title || "Where light becomes eternal.";
  const support = hero.support || section.body || "";
  const ctaLabel = section.cta_label || "View the collection";
  const ctaHref = section.cta_href || "/collections";
  const eyebrow = config.eyebrow || `${brand} — the signature collection`;

  return (
    <section className="hm-hero" aria-label={eyebrow}>
      <div className="rm-container hm-hero__copy">
        <p className="hm-hero__kicker">
          <i className="hm-hero__dot" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="hm-hero__title rm-pre">{headline}</h1>
        {support && <p className="hm-hero__support">{support}</p>}
        <div className="hm-hero__cta">
          <TextLink as={Link} to={ctaHref}>{ctaLabel}</TextLink>
          <span className="hm-hero__scroll" aria-hidden="true">Scroll ↓</span>
        </div>
      </div>

      <div className="rm-container hm-hero__stage">
        <div className="hm-hero__frame rm-bend" {...bendProps}>
          {poster && <img src={poster} alt="" fetchpriority="high" decoding="async" />}
        </div>
        <p className="hm-hero__fig rm-label">
          <span>01 — The signature collection</span>
          <span>The {brand} atelier</span>
        </p>
      </div>
    </section>
  );
}
