import type { ArticleDetail, ArticleInput, Category, CategoryInput, LoginResponse, SiteConfig, SiteConfigInput, Tag } from "@youngblog/shared";

const API_URL = import.meta.env.VITE_API_URL ?? "/api/v1";

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const detail = await response.text();

    if (response.status === 401) {
      throw new Error("邮箱或密码不正确。");
    }

    if (response.status >= 500) {
      throw new Error("后端服务暂时不可用，请稍后重试。");
    }

    throw new Error(detail || "请求失败，请稍后重试。");
  }
  return response.json();
}

function toFriendlyNetworkError(error: unknown, fallback: string): Error {
  if (error instanceof TypeError) {
    return new Error("无法连接后端服务，请稍后重试。");
  }

  if (error instanceof Error) {
    return error;
  }

  return new Error(fallback);
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  try {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    return readJson<LoginResponse>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "登录失败，请稍后重试。");
  }
}

export async function getAdminArticles(): Promise<ArticleDetail[]> {
  try {
    const response = await fetch(`${API_URL}/admin/articles`);
    return readJson<ArticleDetail[]>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "获取文章列表失败。");
  }
}

export async function getAdminArticle(id: number): Promise<ArticleDetail> {
  const response = await fetch(`${API_URL}/admin/articles/${id}`);
  return readJson<ArticleDetail>(response);
}

export async function getAdminCategories(): Promise<Category[]> {
  try {
    const response = await fetch(`${API_URL}/admin/categories`);
    return readJson<Category[]>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "获取分类失败。");
  }
}

export async function createCategory(payload: CategoryInput): Promise<Category> {
  try {
    const response = await fetch(`${API_URL}/admin/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return readJson<Category>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "创建分类失败。");
  }
}

export async function getAdminSiteSettings(): Promise<SiteConfig> {
  try {
    const response = await fetch(`${API_URL}/admin/settings/site`);
    return readJson<SiteConfig>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "获取站点设置失败。");
  }
}

export async function updateAdminSiteSettings(payload: SiteConfigInput): Promise<SiteConfig> {
  try {
    const response = await fetch(`${API_URL}/admin/settings/site`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return readJson<SiteConfig>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "更新站点设置失败。");
  }
}

export async function getAdminTags(): Promise<Tag[]> {
  try {
    const response = await fetch(`${API_URL}/admin/tags`);
    return readJson<Tag[]>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "获取标签失败。");
  }
}

export async function createArticle(payload: ArticleInput): Promise<ArticleDetail> {
  try {
    const response = await fetch(`${API_URL}/admin/articles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return readJson<ArticleDetail>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "创建文章失败。");
  }
}

export async function updateArticle(id: number, payload: ArticleInput): Promise<ArticleDetail> {
  try {
    const response = await fetch(`${API_URL}/admin/articles/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return readJson<ArticleDetail>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "更新文章失败。");
  }
}

export async function deleteArticle(id: number): Promise<void> {
  try {
    const response = await fetch(`${API_URL}/admin/articles/${id}`, {
      method: "DELETE",
    });
    await readJson<{ status: string }>(response);
  } catch (error) {
    throw toFriendlyNetworkError(error, "删除文章失败。");
  }
}

export async function uploadImage(file: File, kind: "avatar" | "article"): Promise<string> {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_URL}/admin/uploads/image?kind=${kind}`, {
      method: "POST",
      body: formData,
    });

    const data = await readJson<{ url: string }>(response);
    return data.url;
  } catch (error) {
    throw toFriendlyNetworkError(error, "上传图片失败。");
  }
}
