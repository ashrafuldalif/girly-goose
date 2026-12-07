/* Catalog queries shared by storefront + admin + sitemap. */

export const activeSaleSQL = `(p.sale_price IS NOT NULL AND (p.sale_starts_at IS NULL OR p.sale_starts_at <= 'now') AND (p.sale_ends_at IS NULL OR p.sale_ends_at >= 'now'))`
  .replaceAll("'now'", "strftime('%Y-%m-%dT%H:%M:%fZ','now')");

export const effectivePriceSQL = `CASE WHEN ${activeSaleSQL} THEN p.sale_price ELSE p.price END`;

export const PRODUCT_CARD_FIELDS = `
  p.id, p.name, p.slug, p.sku, p.collection, p.short_description, p.material, p.price, p.sale_price,
  ${activeSaleSQL} AS on_sale, ${effectivePriceSQL} AS effective_price,
  p.status, p.is_featured, p.is_new, p.rating_avg, p.rating_count, p.created_at`;

export async function productImages(db, productIds) {
  if (!productIds.length) return new Map();
  const qs = productIds.map(() => "?").join(",");
  const { results } = await db.prepare(
    `SELECT product_id, url, alt FROM product_images WHERE product_id IN (${qs}) ORDER BY sort_order`
  ).bind(...productIds).all();
  const map = new Map();
  for (const r of results) {
    if (!map.has(r.product_id)) map.set(r.product_id, []);
    map.get(r.product_id).push({ url: r.url, alt: r.alt });
  }
  return map;
}

export async function productVariants(db, productIds) {
  if (!productIds.length) return new Map();
  const qs = productIds.map(() => "?").join(",");
  const { results } = await db.prepare(
    `SELECT pv.id, pv.product_id, pv.name, pv.value, pv.price_delta, pv.sort_order,
            COALESCE(i.quantity, 0) AS stock
       FROM product_variants pv
       LEFT JOIN inventory i ON i.product_id = pv.product_id AND i.variant_id = pv.id
      WHERE pv.product_id IN (${qs}) ORDER BY pv.product_id, pv.name, pv.sort_order`
  ).bind(...productIds).all();
  const map = new Map();
  for (const r of results) {
    if (!map.has(r.product_id)) map.set(r.product_id, []);
    map.get(r.product_id).push(r);
  }
  return map;
}

export async function baseStock(db, productIds) {
  if (!productIds.length) return new Map();
  const qs = productIds.map(() => "?").join(",");
  const { results } = await db.prepare(
    `SELECT product_id, quantity FROM inventory WHERE product_id IN (${qs}) AND variant_id IS NULL`
  ).bind(...productIds).all();
  return new Map(results.map((r) => [r.product_id, r.quantity]));
}

export function decorateProducts(rows, images, variants, baseStockMap) {
  return rows.map((p) => {
    const imgs = images.get(p.id) || [];
    const vs = variants.get(p.id) || [];
    const stock = vs.length ? vs.reduce((a, v) => a + v.stock, 0) : (baseStockMap.get(p.id) ?? 0);
    return {
      ...p,
      on_sale: !!p.on_sale,
      is_featured: !!p.is_featured,
      is_new: !!p.is_new,
      badge_new: !!(p.badge_new ?? (p.created_at && Date.now() - new Date(p.created_at) < 14 * 864e5)),
      badge_popular: !!(p.badge_popular ?? p.is_popular),
      images: imgs,
      hover_image: imgs[1]?.url ?? null,
      variants: vs.map((v) => ({ id: v.id, name: v.name, value: v.value, price_delta: v.price_delta, stock: v.stock })),
      stock,
      sold_out: stock === 0,
    };
  });
}

export async function getProductBySlug(db, slug) {
  const row = await db.prepare(
    `SELECT p.* FROM products p WHERE p.slug = ?1`
  ).bind(slug).first();
  return row;
}
