import type { ArticleDetail, ArticleSummary, Category, SiteConfig, Tag } from "@youngblog/shared";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export async function getSiteConfig(): Promise<SiteConfig> {
  const response = await fetch(`${API_URL}/settings/site`, { cache: "no-store" });
  return response.json();
}

export async function getArticles(filters?: { category?: string; tag?: string }): Promise<ArticleSummary[]> {
  const params = new URLSearchParams();
  if (filters?.category) params.set("category", filters.category);
  if (filters?.tag) params.set("tag", filters.tag);
  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetch(`${API_URL}/articles${query}`, { cache: "no-store" });
  return response.json();
}

export async function getArticle(slug: string): Promise<ArticleDetail> {
  const response = await fetch(`${API_URL}/articles/${slug}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to load article");
  }
  return response.json();
}

export async function getCategories(): Promise<Category[]> {
  const response = await fetch(`${API_URL}/categories`, { cache: "no-store" });
  return response.json();
}

export async function getTags(): Promise<Tag[]> {
  const response = await fetch(`${API_URL}/tags`, { cache: "no-store" });
  return response.json();
}

export async function getTag(slug: string): Promise<Tag> {
  const response = await fetch(`${API_URL}/tags/${slug}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Failed to load tag");
  }
  return response.json();
}
