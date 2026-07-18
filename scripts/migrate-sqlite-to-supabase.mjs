import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { extname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const args = new Set(process.argv.slice(2));
const replace = args.has("--replace");
const skipAssets = args.has("--skip-assets");
const sqlitePath = "apps/server/youngblog.db";
const uploadsRoot = "apps/server/uploads";
const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "youngblog-assets";

const supabaseUrl = requiredEnv("SUPABASE_URL");
const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function readTable(table) {
  const output = execFileSync("sqlite3", [sqlitePath, "-json", `select * from ${table}`], {
    encoding: "utf8",
  }).trim();
  return output ? JSON.parse(output) : [];
}

function mimeTypeFor(path) {
  const extension = extname(path).toLowerCase();
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  if (extension === ".gif") return "image/gif";
  if (extension === ".avif") return "image/avif";
  return "application/octet-stream";
}

async function assertNoError(result, fallback) {
  if (result.error) {
    throw new Error(result.error.message || fallback);
  }
  return result.data;
}

async function targetHasData() {
  for (const table of ["categories", "tags", "articles", "site_config"]) {
    const result = await supabase.from(table).select("id", { count: "exact", head: true });
    if (result.error) throw new Error(result.error.message);
    if ((result.count ?? 0) > 0) return true;
  }
  return false;
}

async function clearTarget() {
  await assertNoError(await supabase.from("article_tags").delete().not("article_id", "is", null), "clear article_tags failed");
  await assertNoError(await supabase.from("articles").delete().not("id", "is", null), "clear articles failed");
  await assertNoError(await supabase.from("tags").delete().not("id", "is", null), "clear tags failed");
  await assertNoError(await supabase.from("categories").delete().not("id", "is", null), "clear categories failed");
  await assertNoError(await supabase.from("site_config").delete().eq("id", 1), "clear site_config failed");
}

async function uploadAssets() {
  const uploaded = new Map();
  for (const kind of ["avatar", "article"]) {
    let files = [];
    try {
      files = await readdir(join(uploadsRoot, kind));
    } catch {
      continue;
    }

    for (const file of files) {
      const localPath = join(uploadsRoot, kind, file);
      const objectPath = `${kind}/${file}`;
      const result = await supabase.storage.from(bucket).upload(objectPath, readFileSync(localPath), {
        contentType: mimeTypeFor(file),
        upsert: true,
      });
      if (result.error) throw new Error(result.error.message);
      const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
      uploaded.set(objectPath, data.publicUrl);
    }
  }
  return uploaded;
}

function rewriteUploadUrls(value, uploaded) {
  if (!value) return value;
  return value.replace(/(?:https?:\/\/[^\s)'"<>]+)?\/uploads\/(avatar|article)\/([^\s)'"<>]+)/g, (match, kind, filename) => {
    return uploaded.get(`${kind}/${filename}`) ?? match;
  });
}

async function insertMapped(table, rows, mapRow, idMap) {
  if (rows.length === 0) return;
  for (const row of rows) {
    const result = await supabase.from(table).insert(mapRow(row)).select("id").single();
    const data = await assertNoError(result, `insert ${table} failed`);
    idMap.set(row.id, data.id);
  }
}

async function main() {
  if ((await targetHasData()) && !replace) {
    throw new Error("Target already has data. Re-run with --replace to overwrite it.");
  }

  if (replace) {
    await clearTarget();
  }

  const uploaded = skipAssets ? new Map() : await uploadAssets();
  const categoryMap = new Map();
  const tagMap = new Map();
  const articleMap = new Map();

  await insertMapped(
    "categories",
    readTable("categories"),
    (row) => ({ name: row.name, slug: row.slug }),
    categoryMap,
  );

  await insertMapped("tags", readTable("tags"), (row) => ({ name: row.name, slug: row.slug }), tagMap);

  const siteRows = readTable("site_config");
  if (siteRows[0]) {
    const row = siteRows[0];
    await assertNoError(
      await supabase.from("site_config").insert({
        id: 1,
        title: row.title,
        subtitle: row.subtitle,
        description: row.description,
        keywords: row.keywords,
        about_title: row.about_title,
        about_content: rewriteUploadUrls(row.about_content, uploaded),
        author_name: row.author_name,
        author_bio: row.author_bio,
        author_avatar: rewriteUploadUrls(row.author_avatar, uploaded),
        hero_image: rewriteUploadUrls(row.hero_image, uploaded),
        hero_kicker: row.hero_kicker,
        hero_title: row.hero_title,
        hero_description: row.hero_description,
        sidebar_about: row.sidebar_about,
        font_preset: row.font_preset,
      }),
      "insert site_config failed",
    );
  }

  await insertMapped(
    "articles",
    readTable("articles"),
    (row) => ({
      title: row.title,
      slug: row.slug,
      summary: row.summary,
      content: rewriteUploadUrls(row.content, uploaded),
      cover_image: rewriteUploadUrls(row.cover_image, uploaded),
      published_at: row.published_at,
      is_top: Boolean(row.is_top),
      category_id: row.category_id ? categoryMap.get(row.category_id) : null,
    }),
    articleMap,
  );

  const articleTags = readTable("article_tags")
    .map((row) => ({
      article_id: articleMap.get(row.article_id),
      tag_id: tagMap.get(row.tag_id),
    }))
    .filter((row) => row.article_id && row.tag_id);

  if (articleTags.length > 0) {
    await assertNoError(await supabase.from("article_tags").insert(articleTags), "insert article_tags failed");
  }

  console.log("Migration complete.");
  console.log(`Uploaded assets: ${uploaded.size}`);
  console.log(`Categories: ${categoryMap.size}`);
  console.log(`Tags: ${tagMap.size}`);
  console.log(`Articles: ${articleMap.size}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
