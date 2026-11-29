import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { initialProjects, initialServices, initialSettings, initialTestimonials } from "./seedData.mjs";
import { parseYouTubeUrl } from "./youtube.mjs";

let dbInstance = null;

function nowIso() {
  return new Date().toISOString();
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseJson(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function getDb(dbFilePath) {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
  const db = new DatabaseSync(dbFilePath);
  db.exec("PRAGMA journal_mode = WAL;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      icon_name TEXT NOT NULL DEFAULT 'Sparkles',
      image TEXT NOT NULL DEFAULT '',
      short TEXT NOT NULL,
      description TEXT NOT NULL,
      deliverables_json TEXT NOT NULL DEFAULT '[]',
      cta_text TEXT NOT NULL DEFAULT 'Start a Project',
      cta_link TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 1,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      client TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      short TEXT NOT NULL,
      image TEXT NOT NULL,
      project_url TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL DEFAULT 'square',
      challenge TEXT NOT NULL DEFAULT '',
      solution TEXT NOT NULL DEFAULT '',
      results_json TEXT NOT NULL DEFAULT '[]',
      display_order INTEGER NOT NULL DEFAULT 1,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      quote TEXT NOT NULL DEFAULT '',
      youtube_url TEXT NOT NULL DEFAULT '',
      youtube_id TEXT NOT NULL DEFAULT '',
      embed_url TEXT NOT NULL DEFAULT '',
      thumbnail_url TEXT NOT NULL DEFAULT '',
      video TEXT NOT NULL DEFAULT '',
      poster TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 1,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      service TEXT NOT NULL,
      service_slug TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL,
      extra_fields_json TEXT NOT NULL DEFAULT '{}',
      form_name TEXT NOT NULL DEFAULT 'Website Contact Form',
      page_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL,
      title TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      requested_service TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY,
      endpoint TEXT UNIQUE NOT NULL,
      keys_json TEXT NOT NULL,
      user_agent TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  seedIfEmpty(db);
  dbInstance = db;
  return db;
}

function seedIfEmpty(db) {
  const timestamp = nowIso();

  const serviceCount = db.prepare("SELECT COUNT(*) AS count FROM services").get().count;
  if (serviceCount === 0) {
    const insert = db.prepare(`
      INSERT INTO services (id, slug, title, icon_name, image, short, description, deliverables_json, cta_text, cta_link, display_order, enabled, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of initialServices) {
      insert.run(
        s.slug,
        s.slug,
        s.title,
        s.iconName || "Sparkles",
        s.image || "",
        s.short,
        s.description,
        JSON.stringify(s.deliverables || []),
        s.ctaText || "Start a Project",
        s.ctaLink || `/?service=${s.slug}#contact`,
        s.displayOrder,
        s.enabled ? 1 : 0,
        timestamp,
        timestamp,
      );
    }
  } else {
    // Upgrade legacy service icons to branded Icons8 marks
    db.prepare("UPDATE services SET icon_name = 'GoogleAds' WHERE slug = 'google-ads' AND icon_name = 'MousePointerClick'").run();
    db.prepare("UPDATE services SET icon_name = 'Meta' WHERE slug = 'meta-ads' AND icon_name = 'Megaphone'").run();
    db.prepare("UPDATE services SET icon_name = 'LeadGeneration' WHERE slug = 'lead-generation' AND icon_name = 'Magnet'").run();
    db.prepare("UPDATE services SET icon_name = 'SocialMediaMarketing' WHERE slug = 'social-media-marketing' AND icon_name = 'Share2'").run();
    db.prepare("UPDATE services SET icon_name = 'ContentCreation' WHERE slug = 'video-production' AND icon_name = 'Clapperboard'").run();
    db.prepare("UPDATE services SET icon_name = 'SeoIcon' WHERE slug = 'seo' AND icon_name = 'Search'").run();
    db.prepare("UPDATE services SET icon_name = 'WebsiteDevelopment' WHERE slug = 'website-development' AND icon_name = 'Code2'").run();
    db.prepare("UPDATE services SET icon_name = 'GoogleBusinessProfile' WHERE slug = 'google-business-profile' AND icon_name = 'MapPin'").run();
    db.prepare("UPDATE services SET icon_name = 'BrandingDesign' WHERE slug = 'branding-design' AND icon_name = 'PenTool'").run();
  }

  const projectCount = db.prepare("SELECT COUNT(*) AS count FROM projects").get().count;
  if (projectCount === 0) {
    const insert = db.prepare(`
      INSERT INTO projects (id, slug, client, category, title, short, image, project_url, size, challenge, solution, results_json, display_order, enabled, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of initialProjects) {
      insert.run(
        p.slug,
        p.slug,
        p.client,
        p.category,
        p.title,
        p.short,
        p.image,
        p.projectUrl || "",
        p.size || "square",
        p.challenge || "",
        p.solution || "",
        JSON.stringify(p.results || []),
        p.displayOrder,
        p.enabled ? 1 : 0,
        timestamp,
        timestamp,
      );
    }
  }

  const testimonialCount = db.prepare("SELECT COUNT(*) AS count FROM testimonials").get().count;
  if (testimonialCount === 0) {
    const insert = db.prepare(`
      INSERT INTO testimonials (id, name, role, company, title, quote, youtube_url, youtube_id, embed_url, thumbnail_url, video, poster, display_order, enabled, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of initialTestimonials) {
      insert.run(
        t.id,
        t.name,
        t.role || "",
        t.company || "",
        t.title || "",
        t.quote || "",
        t.youtubeUrl || "",
        t.youtubeId || "",
        t.embedUrl || "",
        t.thumbnailUrl || "",
        t.video || "",
        t.poster || "",
        t.displayOrder,
        t.enabled ? 1 : 0,
        timestamp,
        timestamp,
      );
    }
  }

  const settingsRow = db.prepare("SELECT key FROM settings WHERE key = 'site'").get();
  if (!settingsRow) {
    db.prepare("INSERT INTO settings (key, value_json, updated_at) VALUES ('site', ?, ?)").run(
      JSON.stringify(initialSettings),
      timestamp,
    );
  }
}

function logActivity(db, entityType, entityId, action, summary) {
  db.prepare(
    "INSERT INTO activity_log (entity_type, entity_id, action, summary, created_at) VALUES (?, ?, ?, ?, ?)",
  ).run(entityType, String(entityId), action, summary, nowIso());
}

function mapService(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    iconName: row.icon_name,
    image: row.image,
    short: row.short,
    description: row.description,
    deliverables: parseJson(row.deliverables_json, []),
    ctaText: row.cta_text,
    ctaLink: row.cta_link,
    displayOrder: row.display_order,
    enabled: Boolean(row.enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProject(row) {
  return {
    id: row.id,
    slug: row.slug,
    client: row.client,
    category: row.category,
    title: row.title,
    short: row.short,
    image: row.image,
    projectUrl: row.project_url,
    size: row.size,
    challenge: row.challenge,
    solution: row.solution,
    results: parseJson(row.results_json, []),
    displayOrder: row.display_order,
    enabled: Boolean(row.enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTestimonial(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    company: row.company,
    title: row.title,
    quote: row.quote,
    youtubeUrl: row.youtube_url,
    youtubeId: row.youtube_id,
    embedUrl: row.embed_url,
    thumbnailUrl: row.thumbnail_url,
    video: row.video,
    poster: row.poster,
    displayOrder: row.display_order,
    enabled: Boolean(row.enabled),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listServices(db, { onlyEnabled = false } = {}) {
  const sql = onlyEnabled
    ? "SELECT * FROM services WHERE enabled = 1 ORDER BY display_order ASC, created_at ASC"
    : "SELECT * FROM services ORDER BY display_order ASC, created_at ASC";
  return db.prepare(sql).all().map(mapService);
}

export function createService(db, input) {
  const title = String(input.title || "").trim();
  const short = String(input.short || "").trim();
  const description = String(input.description || short).trim();
  if (!title) throw Object.assign(new Error("Service title is required."), { statusCode: 400 });
  if (!short) throw Object.assign(new Error("Service summary is required."), { statusCode: 400 });

  let baseSlug = slugify(input.slug || title) || `service-${Date.now()}`;
  let slug = baseSlug;
  let suffix = 2;
  while (db.prepare("SELECT 1 FROM services WHERE slug = ?").get(slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const maxOrder = db.prepare("SELECT COALESCE(MAX(display_order), 0) AS max_order FROM services").get().max_order;
  const displayOrder = Number.isFinite(Number(input.displayOrder)) ? Number(input.displayOrder) : maxOrder + 1;
  const id = crypto.randomUUID();
  const timestamp = nowIso();
  const deliverables = Array.isArray(input.deliverables)
    ? input.deliverables.map((d) => String(d).trim()).filter(Boolean)
    : [];

  db.prepare(`
    INSERT INTO services (id, slug, title, icon_name, image, short, description, deliverables_json, cta_text, cta_link, display_order, enabled, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    slug,
    title,
    String(input.iconName || "Sparkles"),
    String(input.image || "").trim(),
    short,
    description,
    JSON.stringify(deliverables),
    String(input.ctaText || "Start a Project").trim() || "Start a Project",
    String(input.ctaLink || `/?service=${slug}#contact`).trim(),
    displayOrder,
    input.enabled === false ? 0 : 1,
    timestamp,
    timestamp,
  );

  logActivity(db, "service", id, "created", `Added service "${title}"`);
  return mapService(db.prepare("SELECT * FROM services WHERE id = ?").get(id));
}

export function updateService(db, id, input) {
  const existing = db.prepare("SELECT * FROM services WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Service not found."), { statusCode: 404 });

  const title = String(input.title ?? existing.title).trim();
  const short = String(input.short ?? existing.short).trim();
  const description = String(input.description ?? existing.description).trim();
  if (!title) throw Object.assign(new Error("Service title is required."), { statusCode: 400 });
  if (!short) throw Object.assign(new Error("Service summary is required."), { statusCode: 400 });

  let slug = slugify(input.slug ?? existing.slug) || existing.slug;
  const conflict = db.prepare("SELECT id FROM services WHERE slug = ? AND id != ?").get(slug, id);
  if (conflict) throw Object.assign(new Error(`Slug "${slug}" is already used by another service.`), { statusCode: 409 });

  const deliverables = Array.isArray(input.deliverables)
    ? input.deliverables.map((d) => String(d).trim()).filter(Boolean)
    : parseJson(existing.deliverables_json, []);

  const enabled = typeof input.enabled === "boolean" ? (input.enabled ? 1 : 0) : existing.enabled;
  const displayOrder = Number.isFinite(Number(input.displayOrder)) ? Number(input.displayOrder) : existing.display_order;
  const timestamp = nowIso();

  db.prepare(`
    UPDATE services
    SET slug = ?, title = ?, icon_name = ?, image = ?, short = ?, description = ?, deliverables_json = ?, cta_text = ?, cta_link = ?, display_order = ?, enabled = ?, updated_at = ?
    WHERE id = ?
  `).run(
    slug,
    title,
    String(input.iconName ?? existing.icon_name),
    String(input.image ?? existing.image).trim(),
    short,
    description,
    JSON.stringify(deliverables),
    String(input.ctaText ?? existing.cta_text).trim() || "Start a Project",
    String(input.ctaLink ?? existing.cta_link).trim(),
    displayOrder,
    enabled,
    timestamp,
    id,
  );

  logActivity(db, "service", id, "updated", `Updated service "${title}"`);
  return mapService(db.prepare("SELECT * FROM services WHERE id = ?").get(id));
}

export function deleteService(db, id) {
  const existing = db.prepare("SELECT * FROM services WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Service not found."), { statusCode: 404 });
  db.prepare("DELETE FROM services WHERE id = ?").run(id);
  logActivity(db, "service", id, "deleted", `Deleted service "${existing.title}"`);
  return { deleted: true, id };
}

export function reorderItems(db, table, orderedIds) {
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    throw Object.assign(new Error("orderedIds array is required."), { statusCode: 400 });
  }
  const timestamp = nowIso();
  const stmt = db.prepare(`UPDATE ${table} SET display_order = ?, updated_at = ? WHERE id = ?`);
  orderedIds.forEach((id, index) => {
    stmt.run(index + 1, timestamp, id);
  });
  logActivity(db, table, orderedIds[0], "reordered", `Updated display order in ${table}`);
}

export function listProjects(db, { onlyEnabled = false } = {}) {
  const sql = onlyEnabled
    ? "SELECT * FROM projects WHERE enabled = 1 ORDER BY display_order ASC, created_at ASC"
    : "SELECT * FROM projects ORDER BY display_order ASC, created_at ASC";
  return db.prepare(sql).all().map(mapProject);
}

export function createProject(db, input) {
  const title = String(input.title || "").trim();
  const client = String(input.client || "").trim();
  const category = String(input.category || "").trim();
  const short = String(input.short || "").trim();
  const image = String(input.image || "").trim();
  if (!title) throw Object.assign(new Error("Project title is required."), { statusCode: 400 });
  if (!client) throw Object.assign(new Error("Client name is required."), { statusCode: 400 });
  if (!category) throw Object.assign(new Error("Project category is required."), { statusCode: 400 });
  if (!short) throw Object.assign(new Error("Project description is required."), { statusCode: 400 });
  if (!image) throw Object.assign(new Error("Please upload a project image."), { statusCode: 400 });
  if (image.startsWith("data:")) {
    throw Object.assign(new Error("Base64 images are not allowed in the database. Upload the image file instead."), { statusCode: 400 });
  }

  let baseSlug = slugify(input.slug || `${client}-${title}`) || `project-${Date.now()}`;
  let slug = baseSlug;
  let suffix = 2;
  while (db.prepare("SELECT 1 FROM projects WHERE slug = ?").get(slug)) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const maxOrder = db.prepare("SELECT COALESCE(MAX(display_order), 0) AS max_order FROM projects").get().max_order;
  const displayOrder = Number.isFinite(Number(input.displayOrder)) ? Number(input.displayOrder) : maxOrder + 1;
  const id = crypto.randomUUID();
  const timestamp = nowIso();
  const results = Array.isArray(input.results)
    ? input.results.map((r) => String(r).trim()).filter(Boolean)
    : [];

  db.prepare(`
    INSERT INTO projects (id, slug, client, category, title, short, image, project_url, size, challenge, solution, results_json, display_order, enabled, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    slug,
    client,
    category,
    title,
    short,
    image,
    String(input.projectUrl || "").trim(),
    ["tall", "wide", "square"].includes(input.size) ? input.size : "square",
    String(input.challenge || short).trim(),
    String(input.solution || short).trim(),
    JSON.stringify(results),
    displayOrder,
    input.enabled === false ? 0 : 1,
    timestamp,
    timestamp,
  );

  logActivity(db, "project", id, "created", `Added project "${title}"`);
  return mapProject(db.prepare("SELECT * FROM projects WHERE id = ?").get(id));
}

export function updateProject(db, id, input) {
  const existing = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Project not found."), { statusCode: 404 });

  const title = String(input.title ?? existing.title).trim();
  const client = String(input.client ?? existing.client).trim();
  const category = String(input.category ?? existing.category).trim();
  const short = String(input.short ?? existing.short).trim();
  const image = String(input.image ?? existing.image).trim();
  if (!title || !client || !category || !short || !image) {
    throw Object.assign(new Error("Title, client, category, description, and image are required."), { statusCode: 400 });
  }
  if (image.startsWith("data:")) {
    throw Object.assign(new Error("Base64 images are not allowed in the database."), { statusCode: 400 });
  }

  let slug = slugify(input.slug ?? existing.slug) || existing.slug;
  const conflict = db.prepare("SELECT id FROM projects WHERE slug = ? AND id != ?").get(slug, id);
  if (conflict) throw Object.assign(new Error(`Slug "${slug}" is already in use.`), { statusCode: 409 });

  const results = Array.isArray(input.results)
    ? input.results.map((r) => String(r).trim()).filter(Boolean)
    : parseJson(existing.results_json, []);

  const enabled = typeof input.enabled === "boolean" ? (input.enabled ? 1 : 0) : existing.enabled;
  const displayOrder = Number.isFinite(Number(input.displayOrder)) ? Number(input.displayOrder) : existing.display_order;
  const timestamp = nowIso();

  db.prepare(`
    UPDATE projects
    SET slug = ?, client = ?, category = ?, title = ?, short = ?, image = ?, project_url = ?, size = ?, challenge = ?, solution = ?, results_json = ?, display_order = ?, enabled = ?, updated_at = ?
    WHERE id = ?
  `).run(
    slug,
    client,
    category,
    title,
    short,
    image,
    String(input.projectUrl ?? existing.project_url).trim(),
    ["tall", "wide", "square"].includes(input.size ?? existing.size) ? (input.size ?? existing.size) : "square",
    String(input.challenge ?? existing.challenge).trim(),
    String(input.solution ?? existing.solution).trim(),
    JSON.stringify(results),
    displayOrder,
    enabled,
    timestamp,
    id,
  );

  logActivity(db, "project", id, "updated", `Updated project "${title}"`);
  return mapProject(db.prepare("SELECT * FROM projects WHERE id = ?").get(id));
}

export function deleteProject(db, id) {
  const existing = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Project not found."), { statusCode: 404 });
  db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  logActivity(db, "project", id, "deleted", `Deleted project "${existing.title}"`);
  return { deleted: true, id };
}

export function listTestimonials(db, { onlyEnabled = false } = {}) {
  const sql = onlyEnabled
    ? "SELECT * FROM testimonials WHERE enabled = 1 ORDER BY display_order ASC, created_at ASC"
    : "SELECT * FROM testimonials ORDER BY display_order ASC, created_at ASC";
  return db.prepare(sql).all().map(mapTestimonial);
}

export function createTestimonial(db, input) {
  const name = String(input.name || "").trim();
  const quote = String(input.quote || "").trim();
  const youtubeUrl = String(input.youtubeUrl || "").trim();

  if (!name) throw Object.assign(new Error("Customer name is required."), { statusCode: 400 });
  if (!quote) throw Object.assign(new Error("Testimonial description is required."), { statusCode: 400 });

  let youtubeId = "";
  let embedUrl = "";
  let thumbnailUrl = "";
  if (youtubeUrl) {
    const parsed = parseYouTubeUrl(youtubeUrl);
    if (!parsed.valid) {
      throw Object.assign(new Error(parsed.error), { statusCode: 400 });
    }
    youtubeId = parsed.videoId;
    embedUrl = parsed.embedUrl;
    thumbnailUrl = parsed.thumbnailUrl;
  } else {
    throw Object.assign(new Error("Please provide a valid YouTube video URL."), { statusCode: 400 });
  }

  const maxOrder = db.prepare("SELECT COALESCE(MAX(display_order), 0) AS max_order FROM testimonials").get().max_order;
  const displayOrder = Number.isFinite(Number(input.displayOrder)) ? Number(input.displayOrder) : maxOrder + 1;
  const id = crypto.randomUUID();
  const timestamp = nowIso();

  db.prepare(`
    INSERT INTO testimonials (id, name, role, company, title, quote, youtube_url, youtube_id, embed_url, thumbnail_url, video, poster, display_order, enabled, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    name,
    String(input.role || "").trim(),
    String(input.company || "").trim(),
    String(input.title || "").trim(),
    quote,
    youtubeUrl,
    youtubeId,
    embedUrl,
    thumbnailUrl,
    "",
    thumbnailUrl,
    displayOrder,
    input.enabled === false ? 0 : 1,
    timestamp,
    timestamp,
  );

  logActivity(db, "testimonial", id, "created", `Added testimonial from "${name}"`);
  return mapTestimonial(db.prepare("SELECT * FROM testimonials WHERE id = ?").get(id));
}

export function updateTestimonial(db, id, input) {
  const existing = db.prepare("SELECT * FROM testimonials WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Testimonial not found."), { statusCode: 404 });

  const name = String(input.name ?? existing.name).trim();
  const quote = String(input.quote ?? existing.quote).trim();
  if (!name) throw Object.assign(new Error("Customer name is required."), { statusCode: 400 });
  if (!quote) throw Object.assign(new Error("Testimonial description is required."), { statusCode: 400 });

  const youtubeUrl = String(input.youtubeUrl ?? existing.youtube_url).trim();
  let youtubeId = existing.youtube_id;
  let embedUrl = existing.embed_url;
  let thumbnailUrl = existing.thumbnail_url;

  if (youtubeUrl) {
    const parsed = parseYouTubeUrl(youtubeUrl);
    if (!parsed.valid) {
      throw Object.assign(new Error(parsed.error), { statusCode: 400 });
    }
    youtubeId = parsed.videoId;
    embedUrl = parsed.embedUrl;
    thumbnailUrl = parsed.thumbnailUrl;
  } else {
    youtubeId = "";
    embedUrl = "";
    thumbnailUrl = "";
  }

  const enabled = typeof input.enabled === "boolean" ? (input.enabled ? 1 : 0) : existing.enabled;
  const displayOrder = Number.isFinite(Number(input.displayOrder)) ? Number(input.displayOrder) : existing.display_order;
  const timestamp = nowIso();

  db.prepare(`
    UPDATE testimonials
    SET name = ?, role = ?, company = ?, title = ?, quote = ?, youtube_url = ?, youtube_id = ?, embed_url = ?, thumbnail_url = ?, poster = ?, display_order = ?, enabled = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    String(input.role ?? existing.role).trim(),
    String(input.company ?? existing.company).trim(),
    String(input.title ?? existing.title).trim(),
    quote,
    youtubeUrl,
    youtubeId,
    embedUrl,
    thumbnailUrl,
    thumbnailUrl || existing.poster,
    displayOrder,
    enabled,
    timestamp,
    id,
  );

  logActivity(db, "testimonial", id, "updated", `Updated testimonial from "${name}"`);
  return mapTestimonial(db.prepare("SELECT * FROM testimonials WHERE id = ?").get(id));
}

export function deleteTestimonial(db, id) {
  const existing = db.prepare("SELECT * FROM testimonials WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Testimonial not found."), { statusCode: 404 });
  db.prepare("DELETE FROM testimonials WHERE id = ?").run(id);
  logActivity(db, "testimonial", id, "deleted", `Deleted testimonial from "${existing.name}"`);
  return { deleted: true, id };
}

export function getSettings(db) {
  const row = db.prepare("SELECT value_json FROM settings WHERE key = 'site'").get();
  return { ...initialSettings, ...parseJson(row?.value_json, {}) };
}

export function updateSettings(db, input) {
  const current = getSettings(db);
  const next = {
    ...current,
    ...input,
    socials: { ...current.socials, ...(input.socials || {}) },
    seo: { ...current.seo, ...(input.seo || {}) },
  };
  if (!String(next.name || "").trim()) {
    throw Object.assign(new Error("Business name is required."), { statusCode: 400 });
  }
  const timestamp = nowIso();
  db.prepare(
    "INSERT INTO settings (key, value_json, updated_at) VALUES ('site', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at",
  ).run(JSON.stringify(next), timestamp);
  logActivity(db, "settings", "site", "updated", "Updated website settings");
  return next;
}

export function getPublicContent(db) {
  return {
    services: listServices(db, { onlyEnabled: true }),
    projects: listProjects(db, { onlyEnabled: true }),
    testimonials: listTestimonials(db, { onlyEnabled: true }),
    settings: getSettings(db),
  };
}

export function getDashboardSummary(db) {
  const allServices = listServices(db);
  const allProjects = listProjects(db);
  const allTestimonials = listTestimonials(db);
  const leadStats = getLeadStats(db);
  const { unreadCount } = listNotifications(db);
  const recentActivity = db
    .prepare("SELECT id, entity_type AS entityType, entity_id AS entityId, action, summary, created_at AS createdAt FROM activity_log ORDER BY id DESC LIMIT 8")
    .all();

  const recentItems = [
    ...allServices.map((s) => ({ type: "service", id: s.id, title: s.title, updatedAt: s.updatedAt, enabled: s.enabled })),
    ...allProjects.map((p) => ({ type: "project", id: p.id, title: p.title, updatedAt: p.updatedAt, enabled: p.enabled })),
    ...allTestimonials.map((t) => ({ type: "testimonial", id: t.id, title: t.title || t.name, updatedAt: t.updatedAt, enabled: t.enabled })),
  ]
    .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
    .slice(0, 6);

  return {
    counts: {
      services: { total: allServices.length, active: allServices.filter((s) => s.enabled).length },
      projects: { total: allProjects.length, active: allProjects.filter((p) => p.enabled).length },
      testimonials: { total: allTestimonials.length, active: allTestimonials.filter((t) => t.enabled).length },
    },
    leadCounts: leadStats.counts,
    recentLeads: leadStats.recentLeads,
    unreadNotifications: unreadCount,
    recentActivity,
    recentItems,
  };
}

// ============================================================================
// Leads, Real-Time Notifications, Notification Settings & Push Subscriptions
// ============================================================================

export const LEAD_STATUSES = ["New", "Contacted", "Interested", "Converted", "Not Interested"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEFAULT_NOTIFICATION_SETTINGS = {
  desktopEnabled: false,
  pushEnabled: false,
  soundEnabled: true,
  notifyOnNewLead: true,
};

function sanitizeText(value, maxLen = 1000) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

function mapLead(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    company: row.company,
    service: row.service,
    serviceSlug: row.service_slug,
    details: row.details,
    extraFields: parseJson(row.extra_fields_json, {}),
    formName: row.form_name,
    pageUrl: row.page_url,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapNotification(row) {
  return {
    id: row.id,
    leadId: row.lead_id,
    title: row.title,
    customerName: row.customer_name,
    requestedService: row.requested_service,
    message: row.message,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

function generateLeadId() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `LEAD-${datePart}-${randPart}`;
}

export function createLead(db, input) {
  const name = sanitizeText(input.name, 120);
  const email = sanitizeText(input.email, 160);
  const phone = sanitizeText(input.phone, 40);
  const company = sanitizeText(input.company, 160);
  const service = sanitizeText(input.service, 160);
  const serviceSlug = sanitizeText(input.serviceSlug, 120);
  const details = sanitizeText(input.details, 4000);
  const formName = sanitizeText(input.formName || "Website Contact Form", 120) || "Website Contact Form";
  const pageUrl = sanitizeText(input.pageUrl, 500);

  if (name.length < 2) {
    throw Object.assign(new Error("Please enter your full name (at least 2 characters)."), { statusCode: 400 });
  }
  if (!EMAIL_PATTERN.test(email)) {
    throw Object.assign(new Error("Please enter a valid email address."), { statusCode: 400 });
  }
  const compactPhone = phone.replace(/[\s()-]/g, "");
  if (!/^\+?\d{10,15}$/.test(compactPhone)) {
    throw Object.assign(new Error("Please enter a valid phone number (10-15 digits)."), { statusCode: 400 });
  }
  if (!service) {
    throw Object.assign(new Error("Please choose the service you are interested in."), { statusCode: 400 });
  }
  if (details.length < 10) {
    throw Object.assign(new Error("Please include more details about your enquiry (at least 10 characters)."), {
      statusCode: 400,
    });
  }

  const coreKeys = new Set([
    "name",
    "email",
    "phone",
    "company",
    "service",
    "serviceSlug",
    "details",
    "formName",
    "pageUrl",
    "source",
    "submittedAt",
  ]);
  const extraFields = {};
  for (const [k, v] of Object.entries(input || {})) {
    if (!coreKeys.has(k) && v !== undefined && v !== null && String(v).trim() !== "") {
      extraFields[sanitizeText(k, 60)] = sanitizeText(v, 500);
    }
  }

  let id = generateLeadId();
  while (db.prepare("SELECT 1 FROM leads WHERE id = ?").get(id)) {
    id = generateLeadId();
  }

  const timestamp = nowIso();
  db.prepare(`
    INSERT INTO leads (id, name, phone, email, company, service, service_slug, details, extra_fields_json, form_name, page_url, status, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', '', ?, ?)
  `).run(
    id,
    name,
    phone,
    email,
    company,
    service,
    serviceSlug,
    details,
    JSON.stringify(extraFields),
    formName,
    pageUrl,
    timestamp,
    timestamp,
  );

  const notificationId = crypto.randomUUID();
  const notifTitle = "New Website Lead";
  const notifMsg = `${name} enquired about ${service}`;
  db.prepare(`
    INSERT INTO notifications (id, lead_id, title, customer_name, requested_service, message, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(notificationId, id, notifTitle, name, service, notifMsg, timestamp);

  logActivity(db, "lead", id, "created", `New lead from "${name}" (${service})`);

  const lead = mapLead(db.prepare("SELECT * FROM leads WHERE id = ?").get(id));
  const notification = mapNotification(db.prepare("SELECT * FROM notifications WHERE id = ?").get(notificationId));
  const { unreadCount } = listNotifications(db);
  const leadStats = getLeadStats(db);

  return {
    lead,
    notification,
    unreadCount,
    leadCounts: leadStats.counts,
  };
}

export function listLeads(db, filters = {}) {
  const clauses = [];
  const params = [];

  const search = String(filters.search || "").trim().toLowerCase();
  if (search) {
    const like = `%${search}%`;
    clauses.push(
      "(LOWER(id) LIKE ? OR LOWER(name) LIKE ? OR LOWER(phone) LIKE ? OR LOWER(email) LIKE ? OR LOWER(service) LIKE ? OR LOWER(company) LIKE ?)",
    );
    params.push(like, like, like, like, like, like);
  }

  const status = String(filters.status || "").trim();
  if (status && status !== "All") {
    clauses.push("status = ?");
    params.push(status);
  }

  const service = String(filters.service || "").trim();
  if (service && service !== "All") {
    clauses.push("service = ?");
    params.push(service);
  }

  const dateFilter = String(filters.date || "").trim();
  if (dateFilter && dateFilter !== "all") {
    const now = new Date();
    if (dateFilter === "today") {
      const todayPrefix = now.toISOString().slice(0, 10);
      clauses.push("created_at LIKE ?");
      params.push(`${todayPrefix}%`);
    } else if (dateFilter === "7d") {
      const since = new Date(now.getTime() - 7 * 86400000).toISOString();
      clauses.push("created_at >= ?");
      params.push(since);
    } else if (dateFilter === "30d") {
      const since = new Date(now.getTime() - 30 * 86400000).toISOString();
      clauses.push("created_at >= ?");
      params.push(since);
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
      clauses.push("created_at LIKE ?");
      params.push(`${dateFilter}%`);
    }
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = db.prepare(`SELECT * FROM leads ${where} ORDER BY created_at DESC`).all(...params);
  return rows.map(mapLead);
}

export function getLead(db, id) {
  const row = db.prepare("SELECT * FROM leads WHERE id = ?").get(id);
  if (!row) throw Object.assign(new Error("Lead not found."), { statusCode: 404 });
  return mapLead(row);
}

export function updateLead(db, id, input) {
  const existing = db.prepare("SELECT * FROM leads WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Lead not found."), { statusCode: 404 });

  const status = input.status !== undefined ? String(input.status).trim() : existing.status;
  if (!LEAD_STATUSES.includes(status)) {
    throw Object.assign(new Error(`Invalid lead status. Allowed: ${LEAD_STATUSES.join(", ")}`), { statusCode: 400 });
  }

  const notes = input.notes !== undefined ? sanitizeText(input.notes, 4000) : existing.notes;
  const timestamp = nowIso();

  db.prepare("UPDATE leads SET status = ?, notes = ?, updated_at = ? WHERE id = ?").run(status, notes, timestamp, id);

  if (status !== existing.status) {
    logActivity(db, "lead", id, "updated", `Changed lead ${existing.name} status to "${status}"`);
  } else if (notes !== existing.notes) {
    logActivity(db, "lead", id, "updated", `Updated notes on lead "${existing.name}"`);
  }

  return mapLead(db.prepare("SELECT * FROM leads WHERE id = ?").get(id));
}

export function deleteLead(db, id) {
  const existing = db.prepare("SELECT * FROM leads WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Lead not found."), { statusCode: 404 });

  db.prepare("DELETE FROM notifications WHERE lead_id = ?").run(id);
  db.prepare("DELETE FROM leads WHERE id = ?").run(id);
  logActivity(db, "lead", id, "deleted", `Deleted lead "${existing.name}"`);
  return { deleted: true, id };
}

export function getLeadStats(db) {
  const all = db.prepare("SELECT * FROM leads ORDER BY created_at DESC").all().map(mapLead);
  const todayPrefix = new Date().toISOString().slice(0, 10);

  return {
    counts: {
      total: all.length,
      newCount: all.filter((l) => l.status === "New").length,
      contactedCount: all.filter((l) => l.status === "Contacted").length,
      interestedCount: all.filter((l) => l.status === "Interested").length,
      convertedCount: all.filter((l) => l.status === "Converted").length,
      notInterestedCount: all.filter((l) => l.status === "Not Interested").length,
      todayCount: all.filter((l) => (l.createdAt || "").startsWith(todayPrefix)).length,
    },
    recentLeads: all.slice(0, 5),
    servicesUsed: [...new Set(all.map((l) => l.service).filter(Boolean))],
  };
}

function escapeCsvCell(value) {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  if (/[",]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

export function exportLeadsCsv(db, filters = {}) {
  const rows = listLeads(db, filters);
  const headers = [
    "Lead ID",
    "Customer Name",
    "Phone",
    "Email",
    "Company",
    "Requested Service",
    "Status",
    "Message",
    "Admin Notes",
    "Form Name",
    "Page URL",
    "Submitted At",
  ];
  const lines = [headers.join(",")];
  for (const l of rows) {
    lines.push(
      [
        l.id,
        l.name,
        l.phone,
        l.email,
        l.company,
        l.service,
        l.status,
        l.details,
        l.notes,
        l.formName,
        l.pageUrl,
        l.createdAt,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }
  return lines.join("\r\n");
}

export function listNotifications(db) {
  const items = db
    .prepare("SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50")
    .all()
    .map(mapNotification);
  const unreadCount = db.prepare("SELECT COUNT(*) AS count FROM notifications WHERE is_read = 0").get().count;
  return { items, unreadCount };
}

export function markNotificationRead(db, id) {
  const existing = db.prepare("SELECT * FROM notifications WHERE id = ?").get(id);
  if (!existing) throw Object.assign(new Error("Notification not found."), { statusCode: 404 });
  db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ?").run(id);
  return listNotifications(db);
}

export function markAllNotificationsRead(db) {
  db.prepare("UPDATE notifications SET is_read = 1 WHERE is_read = 0").run();
  return listNotifications(db);
}

export function getNotificationSettings(db) {
  const row = db.prepare("SELECT value_json FROM settings WHERE key = 'notifications'").get();
  return { ...DEFAULT_NOTIFICATION_SETTINGS, ...parseJson(row?.value_json, {}) };
}

export function updateNotificationSettings(db, input) {
  const current = getNotificationSettings(db);
  const next = {
    desktopEnabled: typeof input.desktopEnabled === "boolean" ? input.desktopEnabled : current.desktopEnabled,
    pushEnabled: typeof input.pushEnabled === "boolean" ? input.pushEnabled : current.pushEnabled,
    soundEnabled: typeof input.soundEnabled === "boolean" ? input.soundEnabled : current.soundEnabled,
    notifyOnNewLead: typeof input.notifyOnNewLead === "boolean" ? input.notifyOnNewLead : current.notifyOnNewLead,
  };
  const timestamp = nowIso();
  db.prepare(
    "INSERT INTO settings (key, value_json, updated_at) VALUES ('notifications', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at",
  ).run(JSON.stringify(next), timestamp);
  return next;
}

export function savePushSubscription(db, { endpoint, keys, userAgent = "" }) {
  const cleanEndpoint = String(endpoint || "").trim();
  if (!cleanEndpoint || !keys?.p256dh || !keys?.auth) {
    throw Object.assign(new Error("Invalid Web Push subscription payload."), { statusCode: 400 });
  }
  const timestamp = nowIso();
  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO push_subscriptions (id, endpoint, keys_json, user_agent, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET keys_json = excluded.keys_json, user_agent = excluded.user_agent, updated_at = excluded.updated_at
  `).run(id, cleanEndpoint, JSON.stringify({ p256dh: keys.p256dh, auth: keys.auth }), sanitizeText(userAgent, 300), timestamp, timestamp);
  return { subscribed: true };
}

export function deletePushSubscription(db, endpoint) {
  const cleanEndpoint = String(endpoint || "").trim();
  if (cleanEndpoint) {
    db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").run(cleanEndpoint);
  }
  return { unsubscribed: true };
}

export function listPushSubscriptions(db) {
  return db
    .prepare("SELECT * FROM push_subscriptions ORDER BY updated_at DESC")
    .all()
    .map((row) => ({
      id: row.id,
      endpoint: row.endpoint,
      keys: parseJson(row.keys_json, {}),
      userAgent: row.user_agent,
      createdAt: row.created_at,
    }));
}

