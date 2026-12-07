/* Blog — public listing/detail + admin CRUD (Phase 9). */

import { Hono } from "hono";
import { ok, bad, notFound, conflict, str, int, oneOf } from "../utils/http.js";
import { assertCsrf, requireStaff, logActivity, clientIp, rateLimit } from "../utils/auth.js";
import { slugify } from "../utils/http.js";

/* ---------- public ---------- */
export const blog = new Hono();

blog.get("/blog", async (c) => {
  const q = c.req.query();
  const page = Math.max(1, int(q.page || "1", { name: "page", def: 1 }));
  const limit = Math.min(24, Math.max(1, int(q.limit || "9", { name: "limit", def: 9 })));
  const conds = [`status = 'published'`];
  const params = [];
  if (q.category) { conds.push(`category = ?`); params.push(q.category); }
  if (q.q) { conds.push(`(title LIKE ? OR excerpt LIKE ? OR tags LIKE ?)`); const like = `%${q.q}%`; params.push(like, like, like); }
  const where = conds.join(" AND ");
  const total = (await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM blog_posts WHERE ${where}`).bind(...params).first()).n;
  const { results } = await c.env.DB.prepare(
    `SELECT id, title, slug, excerpt, featured_image, author, category, tags, published_at, seo_description
       FROM blog_posts WHERE ${where} ORDER BY published_at DESC LIMIT ? OFFSET ?`
  ).bind(...params, limit, (page - 1) * limit).all();
  const categories = (await c.env.DB.prepare(
    `SELECT category, COUNT(*) AS n FROM blog_posts WHERE status = 'published' GROUP BY category ORDER BY category`
  ).all()).results;
  return ok(c, {
    posts: results.map((r) => ({ ...r, tags: safeJSON(r.tags) || [] })),
    total, page, pages: Math.max(1, Math.ceil(total / limit)),
    categories: categories.filter((x) => x.category),
  });
});

blog.get("/blog/:slug", async (c) => {
  rateLimit({ key: `blog:${clientIp(c)}`, limit: 120, windowMs: 60_000 });
  const post = await c.env.DB.prepare(
    `SELECT id, title, slug, excerpt, content, featured_image, author, category, tags, published_at, seo_title, seo_description
       FROM blog_posts WHERE slug = ?1 AND status = 'published'`
  ).bind(c.req.param("slug")).first();
  if (!post) throw notFound("This journal entry could not be found.");
  const related = (await c.env.DB.prepare(
    `SELECT title, slug, excerpt, featured_image, category, published_at FROM blog_posts
      WHERE status = 'published' AND category = ?1 AND slug != ?2 ORDER BY published_at DESC LIMIT 3`
  ).bind(post.category, post.slug).all());
  return ok(c, {
    post: { ...post, content: safeJSON(post.content) || [], tags: safeJSON(post.tags) || [] },
    related,
  });
});

/* ---------- admin CRUD ---------- */
export const adminBlog = new Hono();
adminBlog.use("*", async (c, next) => { assertCsrf(c); await next(); });
adminBlog.use("*", async (c, next) => { await requireStaff(c, "blog:manage"); await next(); });

adminBlog.get("/blog", async (c) => {
  const q = c.req.query();
  const conds = ["1=1"];
  const params = [];
  if (q.status) { conds.push(`status = ?`); params.push(q.status); }
  if (q.query) { conds.push(`title LIKE ?`); params.push(`%${q.query}%`); }
  const { results } = await c.env.DB.prepare(
    `SELECT id, title, slug, excerpt, featured_image, author, category, status, published_at, updated_at
       FROM blog_posts WHERE ${conds.join(" AND ")} ORDER BY updated_at DESC LIMIT 100`
  ).bind(...params).all();
  return ok(c, { posts: results });
});

adminBlog.get("/blog/:id", async (c) => {
  const row = await c.env.DB.prepare(`SELECT * FROM blog_posts WHERE id = ?1`).bind(int(c.req.param("id"), { name: "id", min: 1 })).first();
  if (!row) throw notFound("Post not found.");
  return ok(c, { post: { ...row, content: safeJSON(row.content) || [], tags: safeJSON(row.tags) || [] } });
});

function blogInput(body) {
  const title = str(body.title, { name: "Title", min: 2, max: 160 });
  const slug = slugify(str(body.slug, { name: "Slug", required: false, def: title, max: 120 }));
  if (!Array.isArray(body.content)) throw bad("Content must be an array of blocks.");
  return [
    title, slug,
    str(body.excerpt, { name: "Excerpt", required: false, max: 400, def: null }),
    JSON.stringify(body.content),
    str(body.featured_image, { name: "Featured image", required: false, max: 500, def: null }),
    str(body.author, { name: "Author", required: false, max: 80, def: "GIRLY GOOSE Atelier" }),
    str(body.category, { name: "Category", required: false, max: 60, def: null }),
    JSON.stringify(Array.isArray(body.tags) ? body.tags.map((t) => String(t).slice(0, 40)) : []),
    oneOf(body.status, ["draft", "published"], { name: "Status", required: false, def: "draft" }),
    body.status === "published" ? new Date().toISOString() : null,
    str(body.seo_title, { name: "SEO title", required: false, max: 160, def: null }),
    str(body.seo_description, { name: "SEO description", required: false, max: 300, def: null }),
  ];
}

adminBlog.post("/blog", async (c) => {
  const b = blogInput(await c.req.json().catch(() => ({})));
  const clash = await c.env.DB.prepare(`SELECT id FROM blog_posts WHERE slug = ?1`).bind(b[1]).first();
  if (clash) throw conflict(`The slug "${b[1]}" is already in use.`);
  const res = await c.env.DB.prepare(
    `INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, author, category, tags, status, published_at, seo_title, seo_description)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)`
  ).bind(...b).run();
  await logActivity(c, c.get("user"), "blog.create", { entityType: "blog", entityId: b[1] });
  return ok(c, { id: res.meta.last_row_id });
});

adminBlog.put("/blog/:id", async (c) => {
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  const existing = await c.env.DB.prepare(`SELECT id, slug FROM blog_posts WHERE id = ?1`).bind(id).first();
  if (!existing) throw notFound("Post not found.");
  const b = blogInput(await c.req.json().catch(() => ({})));
  const clash = await c.env.DB.prepare(`SELECT id FROM blog_posts WHERE slug = ?1 AND id != ?2`).bind(b[1], id).first();
  if (clash) throw conflict(`The slug "${b[1]}" is already in use.`);
  await c.env.DB.prepare(
    `UPDATE blog_posts SET title=?2, slug=?3, excerpt=?4, content=?5, featured_image=?6, author=?7, category=?8,
       tags=?9, status=?10, published_at=COALESCE(?11, published_at), seo_title=?12, seo_description=?13, updated_at=?14 WHERE id=?1`
  ).bind(id, ...b, new Date().toISOString()).run();
  await logActivity(c, c.get("user"), "blog.update", { entityType: "blog", entityId: id });
  return ok(c, { updated: true });
});

adminBlog.delete("/blog/:id", async (c) => {
  const id = int(c.req.param("id"), { name: "id", min: 1 });
  await c.env.DB.prepare(`DELETE FROM blog_posts WHERE id = ?1`).bind(id).run();
  await logActivity(c, c.get("user"), "blog.delete", { entityType: "blog", entityId: id });
  return ok(c, { deleted: true });
});

const safeJSON = (s) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
