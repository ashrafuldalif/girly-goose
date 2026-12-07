#!/usr/bin/env node
/**
 * RAMISA database cleanup — removes test/demo transaction & account data while
 * preserving structure, the Super Admin account, and all CMS content.
 *
 *   npm run db:clean                # local D1: users/commerce/test data (catalog kept)
 *   npm run db:clean -- --catalog   # ALSO clears products/variants/inventory/categories/brands/coupons
 *   npm run db:clean -- --remote    # target the remote (production) database
 *
 * ALWAYS backs up first: wrangler d1 export → backups/ramisa-<date>.sql
 * afterwards: verify the Super Admin can still sign in (printed instructions).
 */
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const remote = args.includes("--remote");
const alsoCatalog = args.includes("--catalog");
const target = remote ? "DB --remote" : "DB --local";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..");

console.log(`\nRAMISA database cleanup → ${remote ? "REMOTE" : "LOCAL"} database\n`);

/* ---------- 1 · backup ---------- */
mkdirSync(path.join(ROOT, "backups"), { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const backupPath = path.join(ROOT, "backups", `ramisa-${stamp}${remote ? "-remote" : "-local"}.sql`);
console.log("1 · backing up database…");
try {
  execSync(`npx wrangler d1 export ${target} --output="${backupPath}"`, { cwd: ROOT, stdio: "inherit" });
  console.log(`   backup saved → ${path.relative(ROOT, backupPath)}\n`);
} catch (e) {
  console.error("   BACKUP FAILED — aborting so no data is deleted without a backup.");
  process.exit(1);
}

/* ---------- 2 · cleanup SQL ---------- */
const statements = [
  "-- chat",
  "DELETE FROM chat_messages;",
  "DELETE FROM conversations;",
  "-- commerce transactions",
  "DELETE FROM coupon_usages;",
  "DELETE FROM coupons;",
  "DELETE FROM reviews;",
  "DELETE FROM notifications;",
  "DELETE FROM returns;",
  "DELETE FROM refunds;",
  "DELETE FROM shipments;",
  "DELETE FROM payments;",
  "DELETE FROM order_status_history;",
  "DELETE FROM order_items;",
  "DELETE FROM orders;",
  "DELETE FROM cart_items;",
  "DELETE FROM carts;",
  "DELETE FROM wishlist_items;",
  "DELETE FROM wishlists;",
  "DELETE FROM stock_movements;",
  "-- support & ops logs",
  "DELETE FROM contact_messages;",
  "DELETE FROM newsletter_subscribers;",
  "DELETE FROM email_outbox;",
  "DELETE FROM activity_logs;",
  "-- addresses of removed accounts",
  "DELETE FROM addresses;",
  "-- media registry entries (files on disk are kept as template assets)",
  "DELETE FROM media;",
];

if (alsoCatalog) {
  statements.push(
    "-- catalog (requested via --catalog)",
    "DELETE FROM product_images;",
    "DELETE FROM product_variants;",
    "DELETE FROM inventory;",
    "DELETE FROM products;",
    "DELETE FROM categories;",
    "DELETE FROM brands;"
  );
}

/* users: every account EXCEPT the Super Admin (role join keeps them even if role_id shifts) */
statements.push(
  `-- users (keeps ONLY Super Admin accounts)`,
  `DELETE FROM users WHERE id NOT IN (
     SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'super_admin'
   );`
);

const sql = statements.join("\n") + "\n";
const cleanupPath = path.join(ROOT, "backups", `cleanup-${stamp}.sql`);
writeFileSync(cleanupPath, sql);

/* ---------- 3 · execute ---------- */
console.log("2 · removing test/demo data…");
execSync(`npx wrangler d1 execute ${target} --file="${cleanupPath}"`, { cwd: ROOT, stdio: "inherit" });

console.log(`
3 · done. Preserved:
   ✓ Super Admin account + authentication + role permissions
   ✓ roles, permissions, role_permissions
   ✓ settings, navigation, pages, homepage sections, banners, testimonials (CMS content)
   ✓ delivery zones & methods
   ✓ database schema and every relationship
   ${alsoCatalog ? "✓ catalog cleared (--catalog)" : "✓ catalog products kept (use --catalog to clear them too)"}

Removed: chat history, coupons, reviews, notifications, orders/items/payments/refunds/
shipments/returns/status history, carts, wishlists, stock movements, contact messages,
newsletter subscribers, email outbox, activity logs, media registry, addresses, and
every user account except Super Admin(s).

Verify the Super Admin can still sign in:
   ${remote ? "open the live site" : "http://127.0.0.1:8787"}/login
   → admin@ramisa.com / (your production password — local seed: Ramisa#2025)
`);
