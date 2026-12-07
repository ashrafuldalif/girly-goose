import { Eyebrow, Media, TextLink, cx, bendProps } from "./Primitives.jsx";
import { Link as RLink } from "react-router-dom";

/** Internal hrefs use the router so the SPA never reloads. */
const SmartLink = ({ href, className, children, ...rest }) =>
  href && href.startsWith("/")
    ? <RLink to={href} className={className} {...rest}>{children}</RLink>
    : <a href={href || "#"} className={className} {...rest}>{children}</a>;

/**
 * Cinematic hero. Desktop is a still poster here — pin + scrub the media to scroll in production
 * (timeline: 0–20% encounter, 20–65% stone detail, 65–100% collection invitation).
 * `compact` is the static mobile / reduced-motion fallback.
 */
export function CinematicHero({
  eyebrow = "GIRLY GOOSE  /  The signature collection",
  headline = "Where light\nbecomes eternal.",
  supportingText = "Exceptional stones. Singular expressions.\nJewelry for the stories only you can tell.",
  ctaLabel = "Enter the collection", ctaHref = "#", poster, posterAlt = "", compact = false,
  footLeft = "Scroll to discover", footRight = "01 — The encounter",
}) {
  return (
    <section className={cx("rm-hero", compact && "rm-hero--compact")}>
      <Media src={poster} alt={posterAlt} tone="dark" />
      {!compact && <Eyebrow>{eyebrow}</Eyebrow>}
      <div className="rm-hero__copy">
        {compact && <Eyebrow>The signature collection</Eyebrow>}
        <h2 className="rm-display-xl rm-hero__title rm-pre" style={compact ? { font: "300 56px/64px var(--font-display)" } : undefined}>{headline}</h2>
        <p className="rm-body rm-hero__text rm-pre">{supportingText}</p>
        <TextLink href={ctaHref} className="rm-label">{ctaLabel}</TextLink>
      </div>
      {!compact && <p className="rm-label rm-hero__foot"><span>{footLeft}</span><span>{footRight}</span></p>}
    </section>
  );
}

/** layout: "image-left" | "image-right" | "full-bleed". Stacks on mobile. */
export function EditorialStory({
  layout = "image-left", eyebrow = "01 / The art of the exceptional",
  headline = "Not simply worn.\nRemembered.",
  body = "A dialogue between light and form. Each piece is a quiet expression of individuality — made to hold a meaning that is entirely your own.",
  ctaLabel = "Explore our world", ctaHref = "#", image, imageAlt = "", tone = "dark",
}) {
  const copy = (
    <div className="rm-editorial__copy">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="rm-display-l rm-editorial__title rm-pre">{headline}</h2>
      <p className="rm-body rm-editorial__body">{body}</p>
      {ctaLabel ? <TextLink as={SmartLink} href={ctaHref}>{ctaLabel}</TextLink> : null}
    </div>
  );
  if (layout === "full-bleed") {
    return <section className="rm-editorial rm-editorial--full"><Media src={image} alt={imageAlt} tone={tone} />{copy}</section>;
  }
  return (
    <section className={cx("rm-editorial", layout === "image-right" && "rm-editorial--right")}>
      <Media className="rm-editorial__image rm-bend" src={image} alt={imageAlt} tone={tone} {...bendProps} />
      {copy}
    </section>
  );
}

export function CraftsmanshipStory({
  eyebrow = "The hand behind the light", headline = "A devotion\nto detail.",
  body = "From the first sketch to the final polish, our design language celebrates the meeting of human touch and extraordinary material.",
  ctaLabel = "Inside the atelier", ctaHref = "#", image, imageAlt = "",
}) {
  return (
    <section className="rm-craft">
      <Media className="rm-craft__image rm-bend" src={image} alt={imageAlt} tone="warm" {...bendProps} />
      <div className="rm-craft__copy">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="rm-display-l rm-craft__title rm-pre">{headline}</h2>
        <p className="rm-body rm-craft__body">{body}</p>
        {ctaLabel ? <TextLink as={SmartLink} href={ctaHref}>{ctaLabel}</TextLink> : null}
      </div>
    </section>
  );
}

/**
 * Marquee. The line repeats seamlessly; the duplicate is aria-hidden and one readable
 * alternative is exposed. Pauses on hover/focus, static for reduced motion (CSS).
 */
export function Marquee({ message = "PRECIOUS BY NATURE.   /   PERSONAL BY DESIGN.   /   ", speed = 40, reverse = false }) {
  const style = { animationDuration: `${speed}s`, animationDirection: reverse ? "reverse" : "normal" };
  const line = message.repeat(2);
  return (
    <div className="rm-marquee" tabIndex={0} role="group" aria-label="Brand statement">
      <span className="rm-sr">{message.replace(/\s*\/\s*/g, " ").trim()}</span>
      <div className="rm-marquee__track" style={style} aria-hidden="true">
        <p className="rm-marquee__line">{line}</p>
        <p className="rm-marquee__line">{line}</p>
      </div>
    </div>
  );
}
