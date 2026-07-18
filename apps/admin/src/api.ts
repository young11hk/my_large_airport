import { createClient } from "@supabase/supabase-js";
import type { ArticleDetail, ArticleInput, Category, CategoryInput, LoginResponse, SiteConfig, SiteConfigInput, Tag } from "@youngblog/shared";

type CategoryRow = {
  id: number;
  name: string;
  slug: string;
};

type TagRow = {
  id: number;
  name: string;
  slug: string;
};

type ArticleRow = {
  id: number;
  title: string;
  slug: string;
  summary: string;
  content: string;
  published_at: string;
  is_top: boolean;
  cover_image: string;
  category_id: number | null;
  categories: CategoryRow | null;
  article_tags: Array<{ tags: TagRow | null }>;
};

type SiteConfigRow = {
  title: string;
  subtitle: string;
  description: string;
  keywords: string;
  about_title: string;
  about_content: string;
  author_name: string;
  author_bio: string;
  author_avatar: string;
  hero_image: string;
  hero_kicker: string;
  hero_title: string;
  hero_description: string;
  sidebar_about: string;
  font_preset: SiteConfig["fontPreset"];
};

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const STORAGE_BUCKET = import.meta.env.VITE_SUPABASE_STORAGE_BUCKET ?? "youngblog-assets";

function getSupabase() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("缺少 Supabase 环境变量，请配置 VITE_SUPABASE_URL 和 VITE_SUPABASE_ANON_KEY。");
  }

  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

const supabase = getSupabase();

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
  };
}

function mapTag(row: TagRow): Tag {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
  };
}

function mapArticle(row: ArticleRow): ArticleDetail {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    content: row.content,
    publishedAt: row.published_at,
    isTop: row.is_top,
    coverImage: row.cover_image,
    category: row.categories ? mapCategory(row.categories) : null,
    tags: row.article_tags.map((item) => item.tags).filter((tag): tag is TagRow => Boolean(tag)).map(mapTag),
  };
}

function mapSiteConfig(row: SiteConfigRow): SiteConfig {
  return {
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    keywords: row.keywords,
    aboutTitle: row.about_title,
    aboutContent: row.about_content,
    authorName: row.author_name,
    authorBio: row.author_bio,
    authorAvatar: row.author_avatar,
    heroImage: row.hero_image,
    heroKicker: row.hero_kicker,
    heroTitle: row.hero_title,
    heroDescription: row.hero_description,
    sidebarAbout: row.sidebar_about,
    fontPreset: row.font_preset,
  };
}

function toArticleRow(payload: ArticleInput) {
  return {
    title: payload.title,
    slug: payload.slug,
    summary: payload.summary,
    content: payload.content,
    published_at: payload.publishedAt,
    is_top: payload.isTop,
    cover_image: payload.coverImage,
    category_id: payload.categoryId,
  };
}

function toSiteConfigRow(payload: SiteConfigInput) {
  return {
    id: 1,
    title: payload.title,
    subtitle: payload.subtitle,
    description: payload.description,
    keywords: payload.keywords,
    about_title: payload.aboutTitle,
    about_content: payload.aboutContent,
    author_name: payload.authorName,
    author_bio: payload.authorBio,
    author_avatar: payload.authorAvatar,
    hero_image: payload.heroImage,
    hero_kicker: payload.heroKicker,
    hero_title: payload.heroTitle,
    hero_description: payload.heroDescription,
    sidebar_about: payload.sidebarAbout,
    font_preset: payload.fontPreset,
  };
}

function toFriendlySupabaseError(error: unknown, fallback: string): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(fallback);
}

function assertNoError(error: { message: string } | null, fallback: string): void {
  if (error) {
    throw new Error(error.message || fallback);
  }
}

function requireData<T>(data: T | null, error: { message: string } | null, fallback: string): T {
  assertNoError(error, fallback);
  if (data === null) {
    throw new Error(fallback);
  }
  return data;
}

const ARTICLE_SELECT = `
  id,
  title,
  slug,
  summary,
  content,
  published_at,
  is_top,
  cover_image,
  category_id,
  categories (
    id,
    name,
    slug
  ),
  article_tags (
    tags (
      id,
      name,
      slug
    )
  )
`;

async function getArticleById(id: number): Promise<ArticleDetail> {
  const { data, error } = await supabase.from("articles").select(ARTICLE_SELECT).eq("id", id).single<ArticleRow>();
  return mapArticle(requireData(data, error, "获取文章失败。"));
}

async function replaceArticleTags(articleId: number, tagIds: number[]): Promise<void> {
  const deleteResult = await supabase.from("article_tags").delete().eq("article_id", articleId);
  assertNoError(deleteResult.error, "更新文章标签失败。");

  if (tagIds.length === 0) return;

  const insertResult = await supabase.from("article_tags").insert(tagIds.map((tagId) => ({ article_id: articleId, tag_id: tagId })));
  assertNoError(insertResult.error, "更新文章标签失败。");
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    assertNoError(error, "邮箱或密码不正确。");

    return {
      access_token: data.session?.access_token ?? "",
      user_name: data.user?.email ?? "Young Admin",
    };
  } catch (error) {
    throw toFriendlySupabaseError(error, "登录失败，请稍后重试。");
  }
}

export async function getAdminArticles(): Promise<ArticleDetail[]> {
  try {
    const { data, error } = await supabase.from("articles").select(ARTICLE_SELECT).order("is_top", { ascending: false }).order("published_at", { ascending: false }).returns<ArticleRow[]>();
    assertNoError(error, "获取文章列表失败。");
    return (data ?? []).map(mapArticle);
  } catch (error) {
    throw toFriendlySupabaseError(error, "获取文章列表失败。");
  }
}

export async function getAdminArticle(id: number): Promise<ArticleDetail> {
  return getArticleById(id);
}

export async function getAdminCategories(): Promise<Category[]> {
  try {
    const { data, error } = await supabase.from("categories").select("id,name,slug").order("id", { ascending: true }).returns<CategoryRow[]>();
    assertNoError(error, "获取分类失败。");
    return (data ?? []).map(mapCategory);
  } catch (error) {
    throw toFriendlySupabaseError(error, "获取分类失败。");
  }
}

export async function createCategory(payload: CategoryInput): Promise<Category> {
  try {
    const { data, error } = await supabase.from("categories").insert({ name: payload.name.trim(), slug: payload.slug.trim() }).select("id,name,slug").single<CategoryRow>();
    return mapCategory(requireData(data, error, "创建分类失败。"));
  } catch (error) {
    throw toFriendlySupabaseError(error, "创建分类失败。");
  }
}

export async function getAdminSiteSettings(): Promise<SiteConfig> {
  try {
    const { data, error } = await supabase.from("site_config").select("*").eq("id", 1).single<SiteConfigRow>();
    return mapSiteConfig(requireData(data, error, "获取站点设置失败。"));
  } catch (error) {
    throw toFriendlySupabaseError(error, "获取站点设置失败。");
  }
}

export async function updateAdminSiteSettings(payload: SiteConfigInput): Promise<SiteConfig> {
  try {
    const { data, error } = await supabase.from("site_config").upsert(toSiteConfigRow(payload)).select("*").single<SiteConfigRow>();
    return mapSiteConfig(requireData(data, error, "更新站点设置失败。"));
  } catch (error) {
    throw toFriendlySupabaseError(error, "更新站点设置失败。");
  }
}

export async function getAdminTags(): Promise<Tag[]> {
  try {
    const { data, error } = await supabase.from("tags").select("id,name,slug").order("name", { ascending: true }).returns<TagRow[]>();
    assertNoError(error, "获取标签失败。");
    return (data ?? []).map(mapTag);
  } catch (error) {
    throw toFriendlySupabaseError(error, "获取标签失败。");
  }
}

export async function createArticle(payload: ArticleInput): Promise<ArticleDetail> {
  try {
    const { data, error } = await supabase.from("articles").insert(toArticleRow(payload)).select("id").single<{ id: number }>();
    const article = requireData(data, error, "创建文章失败。");
    await replaceArticleTags(article.id, payload.tagIds);
    return getArticleById(article.id);
  } catch (error) {
    throw toFriendlySupabaseError(error, "创建文章失败。");
  }
}

export async function updateArticle(id: number, payload: ArticleInput): Promise<ArticleDetail> {
  try {
    const { error } = await supabase.from("articles").update(toArticleRow(payload)).eq("id", id);
    assertNoError(error, "更新文章失败。");
    await replaceArticleTags(id, payload.tagIds);
    return getArticleById(id);
  } catch (error) {
    throw toFriendlySupabaseError(error, "更新文章失败。");
  }
}

export async function deleteArticle(id: number): Promise<void> {
  try {
    const { error } = await supabase.from("articles").delete().eq("id", id);
    assertNoError(error, "删除文章失败。");
  } catch (error) {
    throw toFriendlySupabaseError(error, "删除文章失败。");
  }
}

export async function uploadImage(file: File, kind: "avatar" | "article"): Promise<string> {
  try {
    const extension = file.name.split(".").pop()?.toLowerCase() || "png";
    const filename = `${kind}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(filename, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });
    assertNoError(error, "上传图片失败。");

    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filename);
    return data.publicUrl;
  } catch (error) {
    throw toFriendlySupabaseError(error, "上传图片失败。");
  }
}
