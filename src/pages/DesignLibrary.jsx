import { useState } from "react";
import "../styles/ramisa.css";
import {
  Button, TextLink, EmailField, SizeOption, Disclosure, FilterChip, Media, Reveal, Eyebrow,
  Glyph, ICON_NAMES,
  ProductCard, ProductCardCompact, CollectionToolbar, CollectionGrid, CollectionFeedback,
  CollectionGridMobile, ProductDetail,
  CinematicHero, EditorialStory, CraftsmanshipStory, Marquee,
  Wordmark, DesktopHeader, MegaMenu, MobileNavigation, Testimonial, Newsletter, Footer,
} from "../components/ramisa";

/* ---------- data (replace with CMS / commerce bindings) ---------- */
const PALETTE = [
  ["Obsidian", "#050608"], ["Charcoal", "#1A1D20"], ["Midnight", "#0A111D"], ["Espresso", "#1F120A"],
  ["Diamond", "#FFFFFF"], ["Silver", "#DCE3EC"], ["Pewter", "#7C848E"], ["Gunmetal", "#32373E"],
  ["Rim", "#D8CBB8"], ["Walnut", "#4A2E1B"], ["Caramel", "#7D5231"],
];
const SPACING = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128];
const MEDIA = [["Campaign", "dark"], ["Solitaire", "light"], ["Earrings", "light"], ["Atelier", "warm"]];

const P = {
  solitaire: { id: "eclat", name: "Éclat solitaire", material: "Platinum · Emerald-cut diamond", price: "€2,450", alt: "Emerald-cut solitaire ring" },
  earrings: { id: "ligne", name: "Ligne earrings", material: "Platinum · Brilliant-cut diamonds", price: "€1,680", alt: "Diamond drop earrings" },
  midnight: { id: "midnight", name: "Éclat, midnight edition", material: "Platinum · Emerald-cut diamond", price: "€2,850", alt: "Solitaire on obsidian" },
};
const PRODUCTS = [P.solitaire, P.earrings, P.midnight];
const COMPACT = [
  { ...P.solitaire, material: "Platinum · Diamond" },
  { ...P.earrings, material: "Platinum · Diamond" },
];
const DETAIL = {
  id: "eclat", collection: "The signature collection", name: "Éclat solitaire", price: "€2,450",
  description: "A singular light. An emerald-cut diamond, held in a sculptural platinum setting. Created to become part of your story.",
  material: "PLATINUM 950  /  EMERALD-CUT DIAMOND", defaultSize: "52",
  sizes: [{ size: "50", available: true }, { size: "52", available: true }, { size: "54", available: true }, { size: "56", available: false }],
  details: [
    { title: "Materials & craftsmanship", body: "A sculptural platinum setting, hand-polished to reveal the natural brilliance of the stone." },
    { title: "Shipping & returns", body: "Connect to your delivery and returns policy." },
    { title: "Jewelry care", body: "Connect to your care guide." },
  ],
};

/* ---------- layout helpers ---------- */
function Intro({ n, title, lines }) {
  return (
    <header className="rm-sheet__intro">
      <p className="rm-label rm-eyebrow rm-sheet__meta"><span>GIRLY GOOSE &nbsp;/&nbsp; Design library</span><span>{n} — 05</span></p>
      <h1 className="rm-display-xl">{title}</h1>
      <p className="rm-body rm-sheet__lede rm-pre">{lines}</p>
      <hr className="rm-sheet__rule" />
    </header>
  );
}
const Section = ({ n, title, children }) => (
  <section className="rm-section"><Eyebrow>{n} / {title}</Eyebrow>{children}</section>
);
const Spec = ({ children }) => <p className="rm-label rm-section__spec">{children}</p>;
const Note = ({ children }) => <p className="rm-body-sm rm-section__note">{children}</p>;

export default function DesignLibrary() {
  const [chips, setChips] = useState({ a: false, b: true });
  const [menuOpen, setMenuOpen] = useState(true);
  const [slide, setSlide] = useState(1);

  return (
    <main className="rm-lib">
      {/* ===================== 01 · FOUNDATIONS ===================== */}
      <div className="rm-sheet">
        <Intro n="01" title="The art of restraint."
          lines={"A considered system for extraordinary objects.\nColor, typography, space and motion — held to a single standard."} />

        <Section n="01" title="Brand palette — 60 / 30 / 10">
          <div className="rm-swatches">
            {PALETTE.map(([name, hex]) => (
              <div className="rm-swatch" key={name}>
                <div className="rm-swatch__chip" style={{ background: hex }} />
                <p className="rm-label">{name}</p>
                <p className="rm-caption rm-swatch__hex">{hex}</p>
              </div>
            ))}
          </div>
          <Note>65% dark foundations &nbsp;/&nbsp; 20% diamond &amp; silver &nbsp;/&nbsp; 10% pewter &amp; gunmetal &nbsp;/&nbsp; 5% warm accents</Note>
        </Section>

        <Section n="02" title="Type system">
          <div className="rm-type">
            <p className="rm-display-xl">Light, held forever.</p>
            <p className="rm-display-l">The shape of a memory.</p>
            <p className="rm-heading-m">A study in quiet brilliance</p>
            <p className="rm-heading-s">Extraordinary, in every detail.</p>
            <p className="rm-body">Cormorant Garamond gives the collection its editorial voice.</p>
            <Spec>Discover the collection &nbsp;/&nbsp; Inter Medium · 11 / 16 · +2 tracking</Spec>
          </div>
        </Section>

        <Section n="03" title="Space & proportion">
          <div className="rm-spacing">
            {SPACING.map((s) => (
              <div className="rm-spacing__item" key={s}>
                <div className="rm-spacing__bar" style={{ width: s }} />
                <p className="rm-body-sm">{s} px</p>
              </div>
            ))}
          </div>
          <Note>Square edges · 44 px minimum touch targets · 12-column desktop grid</Note>
        </Section>

        <Section n="04" title="Motion & accessibility">
          <p className="rm-heading-s">200 ms hover &nbsp;/&nbsp; 450 ms transition &nbsp;/&nbsp; 800 ms reveal</p>
          <Note>Ease in-out. Reveal once with a 24 px lift. Keep hero scrubbing tied to scroll, and always provide a reduced-motion fallback.</Note>
          <Eyebrow tone="muted">Tokens & reuse</Eyebrow>
          <Note>Primitive palette → semantic aliases → component bindings. Components read semantic tokens only, so a theme swap never touches component CSS.</Note>
        </Section>

        <Section n="05" title="Image language · Concept campaign">
          <div className="rm-media-grid">
            {MEDIA.map(([name, tone]) => <Media key={name} tone={tone} alt={`${name} campaign image`} />)}
          </div>
        </Section>
      </div>

      {/* ===================== 02 · INTERFACE ===================== */}
      <div className="rm-sheet">
        <Intro n="02" title="Quietly intuitive."
          lines={"Tactile controls, precise states and a deliberately minimal interface.\nSelect any master to customize its properties."} />

        <Section n="01" title="Actions">
          <Spec>Button / 220 × 52 &nbsp;·&nbsp; Default, hover, focus, disabled, loading</Spec>
          <div className="rm-btn-grid">
            {["primary", "secondary"].map((e) =>
              [undefined, "hover", "focus", "disabled", "loading"].map((s) => (
                <Button key={e + s} emphasis={e} state={s}>Explore collection</Button>
              )))}
          </div>
          <Note>Text link / Understated navigation, 44 px target height. Focus uses a visible warm outline.</Note>
          <div className="rm-row">
            {[undefined, "hover", "focus"].map((s) => <TextLink key={String(s)} state={s} href="#" style={{ width: 270 }}>Discover the collection</TextLink>)}
          </div>
        </Section>

        <Section n="02" title="Fields">
          <Note>Email field / Default · Focus · Filled · Error · Disabled · Confirmed</Note>
          <div className="rm-field-grid">
            <EmailField state="default" />
            <EmailField state="focus" />
            <EmailField state="filled" defaultValue="alex@example.com" />
            <EmailField state="error" defaultValue="alex@" />
            <EmailField state="disabled" />
            <EmailField state="confirmed" defaultValue="alex@example.com" />
          </div>
        </Section>

        <Section n="03" title="Selection & disclosure">
          <Spec>Size selector / Available · Selected · Focus · Unavailable</Spec>
          <div className="rm-row">
            <SizeOption size="52" />
            <SizeOption size="52" selected />
            <SizeOption size="52" state="focus" />
            <SizeOption size="52" unavailable />
          </div>
          <Note>Disclosure / Closed and open. Keep supporting details a deliberate step away.</Note>
          <div className="rm-row" style={{ alignItems: "flex-start" }}>
            <div style={{ width: 620, maxWidth: "100%" }}><Disclosure title="Materials & craftsmanship">A sculptural platinum setting, hand-polished to reveal the natural brilliance of the stone.</Disclosure></div>
            <div style={{ width: 620, maxWidth: "100%" }}><Disclosure title="Materials & craftsmanship" defaultOpen>A sculptural platinum setting, hand-polished to reveal the natural brilliance of the stone.</Disclosure></div>
          </div>
        </Section>

        <Section n="04" title="Utility icons">
          <div className="rm-icon-grid">
            {ICON_NAMES.map((n) => (
              <div className="rm-icon-spec" key={n}>
                <span className="rm-icon rm-icon--static"><Glyph name={n} /></span>
                <p className="rm-caption" style={{ textTransform: "capitalize" }}>{n}</p>
              </div>
            ))}
          </div>
          <Note>24 px glyphs / 1.25 px strokes / 44 px targets. Icons inherit the primary text token. No decorative shadows or rounded containers.</Note>
        </Section>
      </div>

      {/* ===================== 03 · COMMERCE ===================== */}
      <div className="rm-sheet">
        <Intro n="03" title="Objects of desire."
          lines={"Product-led patterns that leave room for the extraordinary.\nEvery state accounted for, every price exact."} />

        <Section n="01" title="Product cards">
          <Note>Product card / Default · Hover with quick view · Sold out. All prices are illustrative.</Note>
          <div className="rm-grid">
            <ProductCard product={P.solitaire} />
            <ProductCard product={P.solitaire} state="hover" />
            <ProductCard product={P.solitaire} state="soldout" />
          </div>
        </Section>

        <Section n="02" title="Collection controls & feedback">
          <CollectionToolbar />
          <Note>Collection module / Desktop 3-up, with reusable card instances. 2-up on compact screens.</Note>
          <CollectionGrid products={PRODUCTS} />
          <Note>Collection feedback / Loading · Empty · Error</Note>
          <div className="rm-grid">
            <CollectionFeedback state="loading" />
            <CollectionFeedback state="empty" />
            <CollectionFeedback state="error" />
          </div>
          <Spec>Compact collection / 390 px viewport · 2 columns · 24 px margins · 16 px gap</Spec>
          <CollectionGridMobile products={COMPACT} />
          <ProductCardCompact product={COMPACT[0]} />
          <Spec>Filter chips / Default · Selected · Focus</Spec>
          <div className="rm-row">
            <FilterChip label="Platinum" pressed={chips.a} onToggle={() => setChips({ ...chips, a: !chips.a })} />
            <FilterChip label="Platinum" pressed={chips.b} onToggle={() => setChips({ ...chips, b: !chips.b })} />
            <FilterChip label="Platinum" state="focus" />
          </div>
        </Section>

        <Section n="03" title="Product detail">
          <Spec>Desktop / Product gallery, variant selection and purchase information</Spec>
          <ProductDetail product={DETAIL} />
          <Spec>Mobile / Product gallery, variant selection and purchase information</Spec>
          <ProductDetail product={DETAIL} compact />
          <Note>Implementation / Require a valid variant before purchase. Announce inventory, validation and bag updates to assistive technology. Keep purchase disabled while a request is pending.</Note>
        </Section>
      </div>

      {/* ===================== 04 · STORYTELLING ===================== */}
      <div className="rm-sheet">
        <Intro n="04" title="An unfolding story."
          lines={"Cinematic modules, composed as one editorial language.\nMedia and copy remain replaceable; layout stays considered."} />

        <Section n="01" title="Cinematic hero">
          <CinematicHero />
          <CinematicHero compact />
          <Note>Timeline / 0–20% encounter → 20–65% stone detail → 65–100% collection invitation. Use a static poster for reduced motion.</Note>
        </Section>

        <Section n="02" title="Editorial story">
          <Reveal><EditorialStory layout="image-left" /></Reveal>
          <Reveal><EditorialStory layout="image-right" tone="warm" /></Reveal>
          <Reveal><EditorialStory layout="full-bleed" /></Reveal>
        </Section>

        <Section n="03" title="Craftsmanship">
          <Reveal><CraftsmanshipStory /></Reveal>
        </Section>

        <Section n="04" title="Marquee">
          <Marquee />
          <p className="rm-caption rm-section__spec">INTENTIONAL CROP / Repeat the line seamlessly in production; keep the rest of the page still.</p>
        </Section>
      </div>

      {/* ===================== 05 · BRAND & ENGAGEMENT ===================== */}
      <div className="rm-sheet">
        <Intro n="05" title="A lasting connection."
          lines={"Navigation, conversation and considered closing moments.\nDesign states only — connect services during implementation."} />

        <Section n="01" title="Navigation">
          <Wordmark />
          <DesktopHeader appearance="transparent" />
          <DesktopHeader appearance="solid" />
          <MegaMenu />
        </Section>

        <Section n="02" title="Mobile navigation">
          <div className="rm-row">
            <MobileNavigation inline open={false} />
            <MobileNavigation inline open={menuOpen} onOpenChange={setMenuOpen} />
          </div>
        </Section>

        <Section n="03" title="Testimonial">
          <Testimonial index={slide} total={3} onPrev={() => setSlide(slide === 1 ? 3 : slide - 1)} onNext={() => setSlide((slide % 3) + 1)} />
        </Section>

        <Section n="04" title="Newsletter">
          <Note>Newsletter / Default, validation error and service-confirmed reference states. No service is connected.</Note>
          <div className="rm-stack">
            <Newsletter status="idle" />
            <Newsletter status="error" defaultValue="alex@" />
            <Newsletter status="confirmed" defaultValue="alex@example.com" />
          </div>
        </Section>

        <Section n="05" title="Footer">
          <Footer />
        </Section>
      </div>
    </main>
  );
}
