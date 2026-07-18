import { createClient } from "@supabase/supabase-js";
import type { ArticleDetail, ArticleSummary, Category, SiteConfig, Tag } from "@youngblog/shared";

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
  content?: string;
  published_at: string;
  is_top: boolean;
  cover_image: string;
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

function getSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return createClient(supabaseUrl, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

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

function mapArticle(row: ArticleRow): ArticleSummary | ArticleDetail {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary,
    content: row.content ?? "",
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

function throwIfError(error: { message: string } | null): void {
  if (error) {
    throw new Error(error.message);
  }
}

function requireData<T>(data: T | null, error: { message: string } | null): T {
  throwIfError(error);
  if (data === null) {
    throw new Error("Supabase returned no data");
  }
  return data;
}

function articleSelect(options?: { innerCategory?: boolean; innerTag?: boolean }): string {
  const categoryJoin = options?.innerCategory ? "categories!inner" : "categories";
  const articleTagsJoin = options?.innerTag ? "article_tags!inner" : "article_tags";
  const tagsJoin = options?.innerTag ? "tags!inner" : "tags";

  return `
    id,
    title,
    slug,
    summary,
    content,
    published_at,
    is_top,
    cover_image,
    ${categoryJoin} (
      id,
      name,
      slug
    ),
    ${articleTagsJoin} (
      ${tagsJoin} (
        id,
        name,
        slug
      )
    )
  `;
}

export async function getSiteConfig(): Promise<SiteConfig> {
  const { data, error } = await getSupabase().from("site_config").select("*").eq("id", 1).single<SiteConfigRow>();
  return mapSiteConfig(requireData(data, error));
}

export async function getArticles(filters?: { category?: string; tag?: string }): Promise<ArticleSummary[]> {
  const supabase = getSupabase();
  let query = supabase
    .from("articles")
    .select(articleSelect({ innerCategory: Boolean(filters?.category), innerTag: Boolean(filters?.tag) }))
    .order("is_top", { ascending: false })
    .order("published_at", { ascending: false });

  if (filters?.category) {
    query = query.eq("categories.slug", filters.category);
  }

  if (filters?.tag) {
    query = query.eq("article_tags.tags.slug", filters.tag);
  }

  const { data, error } = await query.returns<ArticleRow[]>();
  throwIfError(error);
  return (data ?? []).map((article) => mapArticle(article) as ArticleSummary);
}

export async function getArticle(slug: string): Promise<ArticleDetail> {
  const { data, error } = await getSupabase().from("articles").select(articleSelect()).eq("slug", slug).single<ArticleRow>();
  return mapArticle(requireData(data, error)) as ArticleDetail;
}

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await getSupabase().from("categories").select("id,name,slug").order("id", { ascending: true }).returns<CategoryRow[]>();
  throwIfError(error);
  return (data ?? []).map(mapCategory);
}

export async function getTags(): Promise<Tag[]> {
  const { data, error } = await getSupabase().from("tags").select("id,name,slug").order("name", { ascending: true }).returns<TagRow[]>();
  throwIfError(error);
  return (data ?? []).map(mapTag);
}

export async function getTag(slug: string): Promise<Tag> {
  const { data, error } = await getSupabase().from("tags").select("id,name,slug").eq("slug", slug).single<TagRow>();
  return mapTag(requireData(data, error));
}
