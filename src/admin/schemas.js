/* GIRLY GOOSE Studio — CMS form schemas. Content shapes are declared here, not hardcoded per page:
   the generic EntityForm renders from these descriptors, so new fields appear with one line. */

export const CATEGORY_SCHEMA = {
  title: "Category",
  endpoint: "/admin/categories",
  fields: [
    { key: "name", label: "Name", type: "text", required: true },
    { key: "slug", label: "Slug", type: "text", hint: "Auto-filled from name if empty" },
    { key: "description", label: "Description", type: "textarea" },
    { key: "image", label: "Image URL", type: "text", hint: "e.g. /media/jewelry/ring-solitaire.jpg" },
    { key: "parent_id", label: "Parent category", type: "select-ref", ref: "categories", hint: "Leave empty for a top-level category" },
    { key: "sort_order", label: "Sort order", type: "number" },
    { key: "is_active", label: "Active", type: "checkbox", default: true },
  ],
};

export const BRAND_SCHEMA = {
  title: "Brand",
  endpoint: "/admin/brands",
  fields: [
    { key: "name", label: "Name", type: "text", required: true },
    { key: "description", label: "Description", type: "textarea" },
    { key: "logo", label: "Logo URL", type: "text" },
    { key: "is_active", label: "Active", type: "checkbox", default: true },
  ],
};

export const COUPON_SCHEMA = {
  title: "Coupon",
  endpoint: "/admin/coupons",
  fields: [
    { key: "code", label: "Code", type: "text", required: true, hint: "Customers enter this at checkout" },
    { key: "type", label: "Type", type: "select", options: [["percent", "Percentage off"], ["fixed", "Fixed amount (৳)"], ["free_shipping", "Free shipping"]] },
    { key: "value", label: "Value", type: "money-percent", hint: "Percent (1–100) for percent type; taka for fixed; 0 for free shipping" },
    { key: "min_purchase", label: "Minimum purchase (৳)", type: "money", default: 0 },
    { key: "max_uses", label: "Max total uses", type: "number", hint: "Empty = unlimited" },
    { key: "max_uses_per_user", label: "Max uses per customer", type: "number", default: 1 },
    { key: "starts_at", label: "Starts at", type: "datetime-local" },
    { key: "expires_at", label: "Expires at", type: "datetime-local" },
    { key: "is_active", label: "Active", type: "checkbox", default: true },
  ],
};

export const BANNER_SCHEMA = {
  title: "Banner",
  endpoint: "/admin/banners",
  fields: [
    { key: "title", label: "Title", type: "text", required: true },
    { key: "eyebrow", label: "Eyebrow", type: "text" },
    { key: "image", label: "Image URL", type: "text", required: true, media: true },
    { key: "image_mobile", label: "Mobile image URL", type: "text", media: true },
    { key: "link_label", label: "CTA label", type: "text" },
    { key: "link_href", label: "CTA link", type: "text", hint: "e.g. /collections or full URL" },
    { key: "placement", label: "Placement", type: "select", options: [["home_hero", "Homepage hero"], ["home_strip", "Homepage strip"], ["category", "Category page"]] },
    { key: "tone", label: "Tone", type: "select", options: [["dark", "Dark"], ["light", "Light"], ["warm", "Warm"]] },
    { key: "sort_order", label: "Sort order", type: "number" },
    { key: "status", label: "Status", type: "select", options: [["published", "Published"], ["draft", "Draft"]] },
  ],
};

export const TESTIMONIAL_SCHEMA = {
  title: "Testimonial",
  endpoint: "/admin/testimonials",
  fields: [
    { key: "quotation", label: "Quotation", type: "textarea", required: true, hint: "Publish only authentic, approved customer words" },
    { key: "name", label: "Customer name", type: "text", required: true },
    { key: "portrait", label: "Portrait URL", type: "text", media: true },
    { key: "is_verified_purchase", label: "Verified purchase", type: "checkbox" },
    { key: "sort_order", label: "Sort order", type: "number" },
    { key: "status", label: "Status", type: "select", options: [["published", "Published"], ["draft", "Draft"]] },
  ],
};

export const NAV_SCHEMA = {
  title: "Navigation item",
  endpoint: "/admin/nav",
  fields: [
    { key: "menu", label: "Menu", type: "select", options: [["header", "Header"], ["footer_col1", "Footer — col 1"], ["footer_col2", "Footer — col 2"], ["footer_col3", "Footer — col 3"]] },
    { key: "label", label: "Label", type: "text", required: true },
    { key: "href", label: "Link", type: "text", required: true, hint: "Internal (/collections) or external (https://…)" },
    { key: "sort_order", label: "Sort order", type: "number" },
    { key: "is_active", label: "Active", type: "checkbox", default: true },
  ],
};

/* homepage section keys that admins can add */
export const SECTION_KEYS = [
  ["hero", "Cinematic hero"], ["marquee", "Marquee"], ["collection", "Product collection"],
  ["new_arrivals", "New arrivals"], ["best_sellers", "Best sellers"], ["flash_sale", "Flash sale"],
  ["editorial", "Editorial story"], ["craft", "Craftsmanship"], ["banner", "Banner"],
  ["brands", "Brand showcase"], ["testimonials", "Testimonials"], ["newsletter", "Newsletter"],
];

export const SECTION_SCHEMA = {
  title: "Homepage section",
  endpoint: "/admin/sections",
  fields: [
    { key: "key", label: "Type", type: "select", options: SECTION_KEYS, required: true },
    { key: "eyebrow", label: "Eyebrow", type: "text" },
    { key: "title", label: "Title", type: "textarea" },
    { key: "body", label: "Body", type: "textarea" },
    { key: "cta_label", label: "CTA label", type: "text" },
    { key: "cta_href", label: "CTA link", type: "text" },
    { key: "layout", label: "Layout", type: "select", options: [["", "Default"], ["image-left", "Image left"], ["image-right", "Image right"], ["full-bleed", "Full bleed"]] },
    { key: "image", label: "Image URL", type: "text", media: true },
    { key: "tone", label: "Tone", type: "select", options: [["dark", "Dark"], ["light", "Light"], ["warm", "Warm"]] },
    { key: "sort_order", label: "Sort order", type: "number" },
    { key: "status", label: "Status", type: "select", options: [["published", "Published"], ["draft", "Draft"]] },
    { key: "config_json", label: "Config (JSON)", type: "textarea", hint: "Advanced: hero timeline, marquee text, grid source. Must be valid JSON." },
  ],
};

export const STAFF_SCHEMA = {
  title: "Staff account",
  endpoint: "/admin/staff",
  fields: [
    { key: "full_name", label: "Name", type: "text", required: true },
    { key: "email", label: "Email", type: "text", required: true },
    { key: "role_id", label: "Role", type: "select-ref", ref: "roles", required: true },
    { key: "phone", label: "Phone", type: "text" },
  ],
};

/* settings groups for the Settings page (values are free strings; JSON where noted) */
export const SETTINGS_GROUPS = [
  { title: "Brand", keys: [
    ["brand.name", "Brand name"],
    ["brand.tagline", "Tagline (supports line breaks)"],
  ] },
  { title: "Contact", keys: [
    ["contact.email", "Concierge email"], ["contact.phone", "Phone"], ["contact.whatsapp", "WhatsApp"],
    ["contact.address", "Address"], ["contact.hours", "Opening hours"],
  ] },
  { title: "Social", keys: [
    ["social.instagram", "Instagram URL"], ["social.facebook", "Facebook URL"], ["social.pinterest", "Pinterest URL"],
  ] },
  { title: "SEO", keys: [
    ["seo.default_title", "Default meta title"], ["seo.default_description", "Default meta description"],
  ] },
  { title: "Payments", keys: [
    ["payments.bkash_number", "bKash merchant number"], ["payments.nagad_number", "Nagad merchant number"],
    ["payments.rocket_number", "Rocket merchant number"], ["payments.note", "Manual payment note shown at checkout"],
    ["payments.cod_enabled", "COD enabled (1/0)"],
  ] },
  { title: "Delivery & couriers", keys: [
    ["shipping.announcement", "Announcement bar (· separates an accent ending)"],
    ["courier.default", "Default courier"],
  ] },
  { title: "Commerce", keys: [
    ["currency.symbol", "Currency symbol"], ["vat.rate", "VAT rate (%)"],
  ] },
];
