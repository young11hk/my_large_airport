import type { ChangeEvent, FormEvent, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createArticle,
  createCategory,
  deleteArticle,
  getAdminArticles,
  getAdminCategories,
  getAdminSiteSettings,
  getAdminTags,
  login,
  uploadImage,
  updateArticle,
  updateAdminSiteSettings,
} from "./api";
import {
  FONT_PRESET_LABELS,
  countMarkdownWords,
  renderMarkdownToHtml,
} from "@youngblog/shared";
import type { ArticleDetail, ArticleInput, Category, CategoryInput, FontPreset, SiteConfigInput, Tag } from "@youngblog/shared";

type NavKey =
  | "dashboard"
  | "articles"
  | "categories"
  | "interactions"
  | "comments"
  | "notifications"
  | "system"
  | "settings";

type NavGroup = {
  key: string;
  label: string;
  icon: string;
  items: Array<{ key: NavKey; label: string }>;
};

type ArticlePanelView = "list" | "editor";

type CoverCropDraft = {
  imageName: string;
  previewUrl: string;
  imageWidth: number;
  imageHeight: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
};

const EMPTY_FORM: ArticleInput = {
  title: "",
  slug: "",
  summary: "",
  content: "",
  publishedAt: new Date().toISOString().slice(0, 10),
  isTop: false,
  coverImage: "",
  categoryId: null,
  tagIds: [],
};

const EMPTY_SITE_SETTINGS: SiteConfigInput = {
  title: "",
  subtitle: "",
  description: "",
  keywords: "",
  aboutTitle: "",
  aboutContent: "",
  authorName: "",
  authorBio: "",
  authorAvatar: "",
  heroImage: "",
  heroKicker: "",
  heroTitle: "",
  heroDescription: "",
  sidebarAbout: "",
  fontPreset: "classicSerif",
};

const FONT_PRESET_OPTIONS: FontPreset[] = ["classicSerif", "editorialSerif", "modernSans"];
const COVER_CROP_ASPECT = 4 / 5;
const COVER_EXPORT_WIDTH = 1200;
const COVER_EXPORT_HEIGHT = Math.round(COVER_EXPORT_WIDTH / COVER_CROP_ASPECT);

const NAV_GROUPS: NavGroup[] = [
  {
    key: "dashboard",
    label: "仪表盘",
    icon: "◎",
    items: [{ key: "dashboard", label: "总览面板" }],
  },
  {
    key: "content",
    label: "内容管理",
    icon: "▣",
    items: [
      { key: "articles", label: "文章管理" },
      { key: "categories", label: "分类管理" },
    ],
  },
  {
    key: "interaction",
    label: "互动管理",
    icon: "◫",
    items: [
      { key: "interactions", label: "互动概览" },
      { key: "comments", label: "评论占位" },
      { key: "notifications", label: "通知占位" },
    ],
  },
  {
    key: "system",
    label: "系统管理",
    icon: "◌",
    items: [
      { key: "system", label: "系统信息" },
      { key: "settings", label: "站点设置" },
    ],
  },
];

function toFormState(article: ArticleDetail): ArticleInput {
  return {
    title: article.title,
    slug: article.slug,
    summary: article.summary,
    content: article.content,
    publishedAt: article.publishedAt,
    isTop: article.isTop,
    coverImage: article.coverImage,
    categoryId: article.category?.id ?? null,
    tagIds: article.tags.map((tag) => tag.id),
  };
}

function statDelta(value: number): string {
  if (value === 0) return "0%";
  return `${Math.min(100, value * 10)}%`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("图片读取失败，请重新选择文件。"));
    image.src = src;
  });
}

async function createCoverCropDraft(file: File): Promise<CoverCropDraft> {
  const previewUrl = URL.createObjectURL(file);
  const image = await loadImageElement(previewUrl);

  return {
    imageName: file.name,
    previewUrl,
    imageWidth: image.naturalWidth,
    imageHeight: image.naturalHeight,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
  };
}

async function renderCoverBlob(draft: CoverCropDraft): Promise<Blob> {
  const image = await loadImageElement(draft.previewUrl);
  const canvas = document.createElement("canvas");
  canvas.width = COVER_EXPORT_WIDTH;
  canvas.height = COVER_EXPORT_HEIGHT;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("浏览器暂时无法处理封面裁剪。");
  }

  const imageAspect = draft.imageWidth / draft.imageHeight;
  let baseCropWidth = draft.imageWidth;
  let baseCropHeight = draft.imageHeight;

  if (imageAspect > COVER_CROP_ASPECT) {
    baseCropWidth = draft.imageHeight * COVER_CROP_ASPECT;
  } else {
    baseCropHeight = draft.imageWidth / COVER_CROP_ASPECT;
  }

  const cropWidth = baseCropWidth / draft.zoom;
  const cropHeight = baseCropHeight / draft.zoom;
  const maxShiftX = (baseCropWidth - cropWidth) / 2;
  const maxShiftY = (baseCropHeight - cropHeight) / 2;
  const centerX = draft.imageWidth / 2 + (draft.offsetX / 100) * maxShiftX;
  const centerY = draft.imageHeight / 2 + (draft.offsetY / 100) * maxShiftY;
  const sourceX = clamp(centerX - cropWidth / 2, 0, draft.imageWidth - cropWidth);
  const sourceY = clamp(centerY - cropHeight / 2, 0, draft.imageHeight - cropHeight);

  context.drawImage(image, sourceX, sourceY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.92);
  });

  if (!blob) {
    throw new Error("封面裁剪导出失败，请重试。");
  }

  return blob;
}

export default function App() {
  const editorWorkspaceRef = useRef<HTMLDivElement | null>(null);
  const contentEditorRef = useRef<HTMLTextAreaElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const heroImageInputRef = useRef<HTMLInputElement | null>(null);
  const coverImageInputRef = useRef<HTMLInputElement | null>(null);
  const coverCropUrlRef = useRef<string | null>(null);
  const articleImageInputRef = useRef<HTMLInputElement | null>(null);
  const photoCardInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const resizeStateRef = useRef<{ active: boolean; pointerId: number | null }>({ active: false, pointerId: null });
  const [articles, setArticles] = useState<ArticleDetail[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState<number | null>(null);
  const [token, setToken] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formState, setFormState] = useState<ArticleInput>(EMPTY_FORM);
  const [notice, setNotice] = useState("");
  const [categoryForm, setCategoryForm] = useState<CategoryInput>({ name: "", slug: "" });
  const [categorySaving, setCategorySaving] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteConfigInput>(EMPTY_SITE_SETTINGS);
  const [siteSaving, setSiteSaving] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState(false);
  const [coverCropDraft, setCoverCropDraft] = useState<CoverCropDraft | null>(null);
  const [activeView, setActiveView] = useState<NavKey>("dashboard");
  const [articlePanelView, setArticlePanelView] = useState<ArticlePanelView>("list");
  const [editorSplit, setEditorSplit] = useState(50);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    dashboard: true,
    content: true,
    interaction: true,
    system: true,
  });

  async function loadDashboardData() {
    const [articleData, categoryData, tagData, siteData] = await Promise.all([
      getAdminArticles(),
      getAdminCategories(),
      getAdminTags(),
      getAdminSiteSettings(),
    ]);
    setArticles(articleData);
    setCategories(categoryData);
    setTags(tagData);
    setSiteSettings(siteData);
  }

  useEffect(() => {
    const savedToken = window.localStorage.getItem("youngblog_admin_token");
    const savedUserName = window.localStorage.getItem("youngblog_admin_name");
    if (savedToken) {
      setToken(savedToken);
      setUserName(savedUserName ?? "Young Admin");
      void loadDashboardData();
    }
  }, []);

  useEffect(() => {
    return () => {
      if (coverCropUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(coverCropUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function stopResize() {
      resizeStateRef.current = { active: false, pointerId: null };
    }

    function handlePointerMove(event: PointerEvent) {
      if (!resizeStateRef.current.active || !editorWorkspaceRef.current) return;
      const bounds = editorWorkspaceRef.current.getBoundingClientRect();
      if (bounds.width <= 0) return;
      const nextSplit = ((event.clientX - bounds.left) / bounds.width) * 100;
      setEditorSplit(Math.min(70, Math.max(30, nextSplit)));
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", stopResize);
    window.addEventListener("pointercancel", stopResize);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopResize);
      window.removeEventListener("pointercancel", stopResize);
    };
  }, []);

  const pinnedArticles = useMemo(() => articles.filter((article) => article.isTop), [articles]);
  const markdownPreview = useMemo(() => renderMarkdownToHtml(formState.content), [formState.content]);
  const markdownWordCount = useMemo(() => countMarkdownWords(formState.content), [formState.content]);
  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === formState.categoryId) ?? null,
    [categories, formState.categoryId],
  );

  async function handleLogin(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await login(email, password);
      setToken(data.access_token);
      setUserName(data.user_name);
      window.localStorage.setItem("youngblog_admin_token", data.access_token);
      window.localStorage.setItem("youngblog_admin_name", data.user_name);
      await loadDashboardData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    setToken("");
    setUserName("");
    setSelectedArticleId(null);
    setFormState(EMPTY_FORM);
    window.localStorage.removeItem("youngblog_admin_token");
    window.localStorage.removeItem("youngblog_admin_name");
  }

  function handleCreateNew() {
    setSelectedArticleId(null);
    setActiveView("articles");
    setArticlePanelView("editor");
    setFormState({
      ...EMPTY_FORM,
      publishedAt: new Date().toISOString().slice(0, 10),
    });
    setNotice("已切换到新建文章模式。");
  }

  function handleSelectArticle(article: ArticleDetail) {
    setSelectedArticleId(article.id);
    setActiveView("articles");
    setArticlePanelView("editor");
    setFormState(toFormState(article));
    setNotice(`正在编辑：${article.title}`);
  }

  function updateForm<K extends keyof ArticleInput>(key: K, value: ArticleInput[K]) {
    setFormState((current) => ({ ...current, [key]: value }));
  }

  function updateSiteSetting<K extends keyof SiteConfigInput>(key: K, value: SiteConfigInput[K]) {
    setSiteSettings((current) => ({ ...current, [key]: value }));
  }

  function toggleTag(id: number) {
    setFormState((current) => ({
      ...current,
      tagIds: current.tagIds.includes(id) ? current.tagIds.filter((tagId) => tagId !== id) : [...current.tagIds, id],
    }));
  }

  function insertMarkdown(snippet: string, fallback = "") {
    const target = contentEditorRef.current;
    if (!target) {
      updateForm("content", `${formState.content}${formState.content ? "\n" : ""}${snippet}`);
      return;
    }

    const start = target.selectionStart;
    const end = target.selectionEnd;
    const selected = formState.content.slice(start, end);
    const replacement = snippet.includes("$SELECTION$") ? snippet.replace("$SELECTION$", selected || fallback) : snippet;
    const nextValue = `${formState.content.slice(0, start)}${replacement}${formState.content.slice(end)}`;

    updateForm("content", nextValue);
    requestAnimationFrame(() => {
      target.focus();
      const cursor = start + replacement.length;
      target.setSelectionRange(cursor, cursor);
    });
  }

  function handleInsertImage() {
    articleImageInputRef.current?.click();
  }

  function handleInsertPhotoCard() {
    photoCardInputRef.current?.click();
  }

  function handleInsertGallery() {
    galleryInputRef.current?.click();
  }

  function handleEditorResizeStart(event: ReactPointerEvent<HTMLButtonElement>) {
    resizeStateRef.current = { active: true, pointerId: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  async function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingAsset(true);
    setError("");
    try {
      const url = await uploadImage(file, "avatar");
      updateSiteSetting("authorAvatar", url);
      setNotice("作者头像已上传，请记得保存站点设置。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传头像失败");
    } finally {
      setUploadingAsset(false);
      event.target.value = "";
    }
  }

  async function handleHeroImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingAsset(true);
    setError("");
    try {
      const url = await uploadImage(file, "article");
      updateSiteSetting("heroImage", url);
      setNotice("首页背景图已上传，请记得保存站点设置。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传首页背景图失败");
    } finally {
      setUploadingAsset(false);
      event.target.value = "";
    }
  }

  async function handleArticleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingAsset(true);
    setError("");
    try {
      const url = await uploadImage(file, "article");
      const caption = window.prompt("输入图片说明（可选）") ?? "";
      insertMarkdown(`![${caption || "图片"}](${url})`, "图片");
      setNotice("文章图片已上传并插入 Markdown。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传文章图片失败");
    } finally {
      setUploadingAsset(false);
      event.target.value = "";
    }
  }

  async function handleCoverImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    try {
      const nextDraft = await createCoverCropDraft(file);
      if (coverCropUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(coverCropUrlRef.current);
      }
      coverCropUrlRef.current = nextDraft.previewUrl;
      setCoverCropDraft(nextDraft);
      setNotice("封面图已载入，请先调整取景，再确认上传。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传文章封面失败");
    }
  }

  function closeCoverCropper() {
    if (coverCropUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(coverCropUrlRef.current);
    }
    coverCropUrlRef.current = null;
    setCoverCropDraft(null);
  }

  async function handleConfirmCoverCrop() {
    if (!coverCropDraft) return;

    setUploadingAsset(true);
    setError("");
    try {
      const blob = await renderCoverBlob(coverCropDraft);
      const baseName = coverCropDraft.imageName.replace(/\.[^/.]+$/, "") || "cover";
      const file = new File([blob], `${baseName}-cover.jpg`, { type: "image/jpeg" });
      const url = await uploadImage(file, "article");
      updateForm("coverImage", url);
      setNotice("文章封面已裁剪并上传，请记得保存文章。");
      closeCoverCropper();
    } catch (err) {
      setError(err instanceof Error ? err.message : "封面裁剪失败");
    } finally {
      setUploadingAsset(false);
    }
  }

  async function handlePhotoCardUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadingAsset(true);
    setError("");
    try {
      const url = await uploadImage(file, "article");
      const caption = window.prompt("输入照片说明") ?? "这是一张正在叙事中的照片。";
      insertMarkdown(`:::photo\n${url}\n${caption}\n:::\n`);
      setNotice("摄影单图卡片已上传并插入。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传摄影图片失败");
    } finally {
      setUploadingAsset(false);
      event.target.value = "";
    }
  }

  async function handleGalleryUpload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, 6);
    if (files.length < 2) {
      event.target.value = "";
      setError("双图画廊至少选择两张图片。");
      return;
    }

    setUploadingAsset(true);
    setError("");
    try {
      const uploaded = await Promise.all(files.map((file) => uploadImage(file, "article")));
      const lines = uploaded.map((url, index) => {
        const caption = window.prompt(`输入第 ${index + 1} 张图片说明`) ?? `第 ${index + 1} 张`;
        return `${url} | ${caption}`;
      });
      insertMarkdown(`:::gallery\n${lines.join("\n")}\n:::\n`);
      setNotice("摄影画廊已上传并插入。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传画廊图片失败");
    } finally {
      setUploadingAsset(false);
      event.target.value = "";
    }
  }

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCategorySaving(true);
    setError("");
    setNotice("");
    try {
      const created = await createCategory({
        name: categoryForm.name.trim(),
        slug: categoryForm.slug.trim(),
      });
      const categoryData = await getAdminCategories();
      setCategories(categoryData);
      setCategoryForm({ name: "", slug: "" });
      setNotice(`分类“${created.name}”已创建。`);
      setActiveView("categories");
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建分类失败");
    } finally {
      setCategorySaving(false);
    }
  }

  async function handleSaveArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload: ArticleInput = {
        ...formState,
        slug: formState.slug.trim(),
        title: formState.title.trim(),
        summary: formState.summary.trim(),
        content: formState.content.trim(),
        coverImage: formState.coverImage.trim(),
      };

      const saved = selectedArticleId
        ? await updateArticle(selectedArticleId, payload)
        : await createArticle(payload);

      await loadDashboardData();
      setSelectedArticleId(saved.id);
      setArticlePanelView("editor");
      setFormState(toFormState(saved));
      setNotice(selectedArticleId ? "文章已更新。" : "文章已创建。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteArticle(article: ArticleDetail) {
    const confirmed = window.confirm(`确认删除文章「${article.title}」吗？此操作不可撤销。`);
    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      await deleteArticle(article.id);
      await loadDashboardData();

      if (selectedArticleId === article.id) {
        setSelectedArticleId(null);
        setArticlePanelView("list");
        setFormState({
          ...EMPTY_FORM,
          publishedAt: new Date().toISOString().slice(0, 10),
        });
      }

      setNotice("文章已删除。");
      setActiveView("articles");
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除文章失败");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSiteSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSiteSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await updateAdminSiteSettings({
        ...siteSettings,
        title: siteSettings.title.trim(),
        subtitle: siteSettings.subtitle.trim(),
        description: siteSettings.description.trim(),
        keywords: siteSettings.keywords.trim(),
        aboutTitle: siteSettings.aboutTitle.trim(),
        aboutContent: siteSettings.aboutContent.trim(),
        authorName: siteSettings.authorName.trim(),
        authorBio: siteSettings.authorBio.trim(),
        authorAvatar: siteSettings.authorAvatar.trim(),
        heroImage: siteSettings.heroImage.trim(),
        heroKicker: siteSettings.heroKicker.trim(),
        heroTitle: siteSettings.heroTitle.trim(),
        heroDescription: siteSettings.heroDescription.trim(),
        sidebarAbout: siteSettings.sidebarAbout.trim(),
        fontPreset: siteSettings.fontPreset,
      });
      setSiteSettings(saved);
      setNotice("站点设置已更新，首页背景图和文案会同步生效。");
      setActiveView("settings");
    } catch (err) {
      setError(err instanceof Error ? err.message : "更新站点设置失败");
    } finally {
      setSiteSaving(false);
    }
  }

  function toggleGroup(groupKey: string) {
    setExpandedGroups((current) => ({ ...current, [groupKey]: !current[groupKey] }));
  }

  function renderDashboard() {
    const articleCount = articles.length;
    const categoryCount = categories.length;
    const tagCount = tags.length;

    return (
      <>
        <section className="welcome-card panel-surface">
          <div className="welcome-avatar">{userName.slice(0, 1)}</div>
          <div>
            <h2>晚上好，{userName}，今天又是充满活力的一天！</h2>
            <p>管理端现在已经有清晰的分组结构，后续我们可以在这个壳子里继续补文章、互动和系统能力。</p>
          </div>
        </section>

        <section className="metric-grid">
          <article className="metric-card panel-surface">
            <div className="metric-icon violet">◎</div>
            <div className="metric-body">
              <div className="metric-label">文章数</div>
              <div className="metric-value">{articleCount}</div>
              <div className="metric-foot">
                <span>置顶: {pinnedArticles.length}</span>
                <span>▲ {statDelta(articleCount)}</span>
              </div>
            </div>
          </article>
          <article className="metric-card panel-surface">
            <div className="metric-icon blue">◌</div>
            <div className="metric-body">
              <div className="metric-label">分类数</div>
              <div className="metric-value">{categoryCount}</div>
              <div className="metric-foot">
                <span>已建立栏目</span>
                <span>▲ {statDelta(categoryCount)}</span>
              </div>
            </div>
          </article>
          <article className="metric-card panel-surface">
            <div className="metric-icon green">◫</div>
            <div className="metric-body">
              <div className="metric-label">标签数</div>
              <div className="metric-value">{tagCount}</div>
              <div className="metric-foot">
                <span>内容索引</span>
                <span>▲ {statDelta(tagCount)}</span>
              </div>
            </div>
          </article>
        </section>

        <section className="dashboard-panels">
          <article className="panel-surface chart-card">
            <div className="card-head">
              <h3>内容趋势</h3>
              <span>最近创建的文章</span>
            </div>
            <div className="chart-bars">
              {articles.slice(0, 6).map((article, index) => (
                <div key={article.id} className="chart-row">
                  <div className="chart-label">{article.title}</div>
                  <div className="chart-track">
                    <div
                      className="chart-fill"
                      style={{ width: `${Math.max(18, 100 - index * 10)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="panel-surface side-summary-card">
            <div className="card-head">
              <h3>分类统计</h3>
              <span>按文章归档</span>
            </div>
            <div className="category-summary-list">
              {categories.map((category) => {
                const count = articles.filter((article) => article.category?.id === category.id).length;
                return (
                  <div key={category.id} className="category-summary-item">
                    <span>{category.name}</span>
                    <strong>{count}</strong>
                  </div>
                );
              })}
            </div>
          </article>
        </section>
      </>
    );
  }

  function renderArticlesManager() {
    return (
      <div className="content-stack">
        <article className="panel-surface article-manager-shell">
          <div className="card-head">
            <div>
              <h3>文章管理</h3>
              <span>把已有文章列表和编辑器拆成两个可切换视图，减少来回滚动的操作成本。</span>
            </div>
            <div className="view-switcher" role="tablist" aria-label="文章管理视图切换">
              <button
                type="button"
                className={articlePanelView === "list" ? "view-switcher-button active" : "view-switcher-button"}
                onClick={() => setArticlePanelView("list")}
              >
                已有文章
              </button>
              <button
                type="button"
                className={articlePanelView === "editor" ? "view-switcher-button active" : "view-switcher-button"}
                onClick={() => setArticlePanelView("editor")}
              >
                {selectedArticleId ? "编辑文章" : "新建文章"}
              </button>
            </div>
          </div>
          {articlePanelView === "list" ? (
            <div className="article-list-panel">
              <div className="card-head article-subhead">
                <h3>已有文章</h3>
                <span>在这里继续编辑旧文章，或直接删除不需要的内容。</span>
              </div>
              <div className="table-like">
                {articles.map((article) => (
                  <div key={article.id} className="table-row table-row-actions">
                    <div>
                      <strong>{article.title}</strong>
                      <p>
                        {article.publishedAt} · {article.category?.name ?? "未分类"} · {article.slug}
                        {article.isTop ? " · 置顶" : ""}
                      </p>
                    </div>
                    <div className="row-actions">
                      <button type="button" className="secondary-button" onClick={() => handleSelectArticle(article)}>
                        编辑
                      </button>
                      <button type="button" className="danger-button" onClick={() => handleDeleteArticle(article)} disabled={saving}>
                        删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form className="editor-form" onSubmit={handleSaveArticle}>
              <input ref={coverImageInputRef} type="file" accept="image/*" className="hidden-file-input" onChange={handleCoverImageUpload} />
              <input ref={articleImageInputRef} type="file" accept="image/*" className="hidden-file-input" onChange={handleArticleImageUpload} />
              <input ref={photoCardInputRef} type="file" accept="image/*" className="hidden-file-input" onChange={handlePhotoCardUpload} />
              <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden-file-input" onChange={handleGalleryUpload} />
              <section className="editor-section">
                <div className="section-head">
                  <h4>{selectedArticleId ? "编辑文章" : "新建文章"}</h4>
                  <span>标题、摘要和路径决定文章的第一层识别。</span>
                </div>
                <div className="form-grid">
                  <label className="field">
                    <span>标题</span>
                    <input value={formState.title} onChange={(event) => updateForm("title", event.target.value)} />
                  </label>
                  <label className="field">
                    <span>Slug</span>
                    <input value={formState.slug} onChange={(event) => updateForm("slug", event.target.value)} />
                  </label>
                </div>

                <label className="field">
                  <span>摘要</span>
                  <textarea rows={3} value={formState.summary} onChange={(event) => updateForm("summary", event.target.value)} />
                </label>

                <label className="field">
                  <span>文章封面图</span>
                  <div className="inline-upload-row">
                    <button type="button" className="secondary-button" onClick={() => coverImageInputRef.current?.click()}>
                      {uploadingAsset ? "上传中..." : formState.coverImage ? "更换并裁剪封面" : "选择并裁剪封面"}
                    </button>
                    {formState.coverImage ? (
                      <button type="button" className="ghost-button" onClick={() => updateForm("coverImage", "")}>
                        删除封面
                      </button>
                    ) : null}
                    <span className="inline-upload-hint">
                      {formState.coverImage ? "封面会铺满文章卡片右侧区域，可再次选图重新裁剪。" : "上传后会先进入裁剪步骤，再用于首页和分类页卡片。"}
                    </span>
                  </div>
                </label>

                {formState.coverImage ? (
                  <div className="preview-card">
                    <div className="preview-label">文章封面预览</div>
                    <div className="hero-preview" style={{ backgroundImage: `url(${formState.coverImage})` }} />
                  </div>
                ) : null}
              </section>

              <section className="editor-section">
                <div className="section-head">
                  <h4>发布设置</h4>
                  <span>分类、标签、日期和置顶在这里控制。</span>
                </div>
                <div className="form-grid form-grid-wide">
                  <label className="field">
                    <span>发布日期</span>
                    <input
                      type="date"
                      value={formState.publishedAt}
                      onChange={(event) => updateForm("publishedAt", event.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>所属分类</span>
                    <select
                      value={formState.categoryId ?? ""}
                      onChange={(event) => updateForm("categoryId", event.target.value ? Number(event.target.value) : null)}
                    >
                      <option value="">未分类</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="checkbox-field checkbox-card">
                    <input
                      type="checkbox"
                      checked={formState.isTop}
                      onChange={(event) => updateForm("isTop", event.target.checked)}
                    />
                    <span>设为置顶文章</span>
                  </label>
                </div>

                <div className="field">
                  <span>标签</span>
                  <div className="chip-list">
                    {tags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        className={formState.tagIds.includes(tag.id) ? "chip active" : "chip"}
                        onClick={() => toggleTag(tag.id)}
                      >
                        #{tag.name}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="editor-section">
                <div className="section-head">
                  <h4>Markdown 编辑器</h4>
                  <span>支持标题、列表、引用、代码块和链接，右侧会实时预览。</span>
                </div>

                <div className="editor-toolbar">
                  <button type="button" className="secondary-button" onClick={() => insertMarkdown("# $SELECTION$", "一级标题")}>
                    H1
                  </button>
                  <button type="button" className="secondary-button" onClick={() => insertMarkdown("## $SELECTION$", "二级标题")}>
                    H2
                  </button>
                  <button type="button" className="secondary-button" onClick={() => insertMarkdown("**$SELECTION$**", "重点内容")}>
                    加粗
                  </button>
                  <button type="button" className="secondary-button" onClick={() => insertMarkdown("> $SELECTION$", "引用一句话")}>
                    引用
                  </button>
                  <button type="button" className="secondary-button" onClick={() => insertMarkdown("- $SELECTION$", "列表项")}>
                    列表
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => insertMarkdown("```ts\n$SELECTION$\n```", "const hello = 'youngblog';")}
                  >
                    代码块
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => insertMarkdown("[$SELECTION$](https://example.com)", "链接文字")}
                  >
                    链接
                  </button>
                  <button type="button" className="secondary-button" onClick={handleInsertImage}>
                    {uploadingAsset ? "上传中..." : "上传图片"}
                  </button>
                </div>

                <div className="photo-toolbox">
                  <div className="photo-toolbox-head">
                    <strong>图片排版工具</strong>
                    <span>所有文章都可以使用单图卡片和画廊块，不再只限摄影分类。</span>
                  </div>
                  <div className="editor-toolbar">
                    <button type="button" className="secondary-button" onClick={handleInsertPhotoCard}>
                      单图卡片
                    </button>
                    <button type="button" className="secondary-button" onClick={handleInsertGallery}>
                      选择画廊图片
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() =>
                        insertMarkdown(
                          ":::photo\nhttps://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80\n在安静的光线里，画面需要先成立，情绪才会出现。\n:::\n\n",
                        )
                      }
                    >
                      插入图片模板
                    </button>
                  </div>
                </div>

                <div
                  ref={editorWorkspaceRef}
                  className="editor-workspace"
                  style={{ ["--editor-split" as string]: `${editorSplit}%` }}
                >
                  <label className="field editor-pane">
                    <span className="editor-pane-head">Markdown 正文</span>
                    <textarea
                      ref={contentEditorRef}
                      rows={18}
                      className="markdown-input"
                      value={formState.content}
                      onChange={(event) => updateForm("content", event.target.value)}
                    />
                  </label>

                  <button
                    type="button"
                    className="editor-resizer"
                    aria-label="调整 Markdown 和预览区域宽度"
                    onPointerDown={handleEditorResizeStart}
                  >
                    <span className="editor-resizer-line" />
                  </button>

                  <div className="editor-pane">
                    <div className="preview-meta editor-pane-head">
                      <span>{markdownWordCount} 个词</span>
                      <span>{formState.content.length} 个字符</span>
                    </div>
                    <div
                      className={selectedCategory?.slug === "photography" ? "markdown-preview markdown-preview-photo" : "markdown-preview"}
                      dangerouslySetInnerHTML={{ __html: markdownPreview || "<p>这里会显示实时预览。</p>" }}
                    />
                  </div>
                </div>
              </section>

              {error ? <p className="error">{error}</p> : null}
              {notice ? <p className="notice">{notice}</p> : null}

              <div className="form-actions">
                <button type="button" className="secondary-button" onClick={handleCreateNew}>
                  新建空白文章
                </button>
                <button type="submit" disabled={saving}>
                  {saving ? "保存中..." : selectedArticleId ? "更新文章" : "创建文章"}
                </button>
              </div>
            </form>
          )}
        </article>
      </div>
    );
  }

  function renderCategoriesManager() {
    return (
      <div className="content-stack">
        <article className="panel-surface">
          <div className="card-head">
            <h3>分类管理</h3>
            <span>新增分类后，前台分类页和顶栏入口会自动使用它们。</span>
          </div>

          <form className="category-panel-form" onSubmit={handleCreateCategory}>
            <div className="form-grid">
              <label className="field">
                <span>分类名</span>
                <input
                  value={categoryForm.name}
                  onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))}
                />
              </label>
              <label className="field">
                <span>Slug</span>
                <input
                  value={categoryForm.slug}
                  onChange={(event) => setCategoryForm((current) => ({ ...current, slug: event.target.value }))}
                />
              </label>
            </div>
            <div className="form-actions">
              <button type="submit" className="secondary-button" disabled={categorySaving}>
                {categorySaving ? "创建中..." : "创建分类"}
              </button>
            </div>
          </form>
        </article>

        <article className="panel-surface">
          <div className="card-head">
            <h3>已有分类</h3>
            <span>文章数量会随着归类实时更新。</span>
          </div>
          <div className="table-like">
            {categories.map((category) => {
              const count = articles.filter((article) => article.category?.id === category.id).length;
              return (
                <div key={category.id} className="table-row">
                  <div>
                    <strong>{category.name}</strong>
                    <p>{category.slug}</p>
                  </div>
                  <span>{count} 篇文章</span>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    );
  }

  function renderInteractions() {
    return (
      <div className="content-stack">
        <article className="panel-surface">
          <div className="card-head">
            <h3>互动管理</h3>
            <span>先搭好与 FlecBlog 一致的管理分区，后续可以把评论、反馈和通知继续接进来。</span>
          </div>
          <div className="placeholder-grid">
            <div className="placeholder-card">
              <strong>评论管理</strong>
              <p>后续可对接评论审核、删除、置顶回复。</p>
            </div>
            <div className="placeholder-card">
              <strong>反馈投诉</strong>
              <p>后续可加入工单流转和站内消息。</p>
            </div>
            <div className="placeholder-card">
              <strong>订阅通知</strong>
              <p>后续可对接邮件订阅与站内提醒。</p>
            </div>
          </div>
        </article>
      </div>
    );
  }

  function renderSystem() {
    return (
      <div className="content-stack">
        <article className="panel-surface">
          <div className="card-head">
            <h3>系统管理</h3>
            <span>保持和 FlecBlog 一样的分组思路，把系统配置相关能力收在一处。</span>
          </div>
          <div className="table-like">
            <div className="table-row">
              <div>
                <strong>运行技术栈</strong>
                <p>React + Vite + TypeScript</p>
              </div>
              <span>管理端</span>
            </div>
            <div className="table-row">
              <div>
                <strong>后端</strong>
                <p>FastAPI + SQLAlchemy + SQLite/PostgreSQL</p>
              </div>
              <span>API</span>
            </div>
            <div className="table-row">
              <div>
                <strong>数据库状态</strong>
                <p>已切换为持久化模型，支持分类与置顶</p>
              </div>
              <span>在线</span>
            </div>
          </div>
        </article>
      </div>
    );
  }

  function renderSettings() {
    return (
      <div className="content-stack">
        <article className="panel-surface">
          <div className="card-head">
            <h3>站点设置</h3>
            <span>这里统一控制首页文字、字体设计、作者信息、关于页内容和侧栏说明。</span>
          </div>

          <form className="editor-form" onSubmit={handleSaveSiteSettings}>
            <input ref={avatarInputRef} type="file" accept="image/*" className="hidden-file-input" onChange={handleAvatarUpload} />
            <input ref={heroImageInputRef} type="file" accept="image/*" className="hidden-file-input" onChange={handleHeroImageUpload} />
            <section className="editor-section">
              <div className="section-head">
                <h4>站点品牌</h4>
                <span>控制顶栏品牌名、基础描述和 SEO 关键词。</span>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>站点标题</span>
                  <input value={siteSettings.title} onChange={(event) => updateSiteSetting("title", event.target.value)} />
                </label>
                <label className="field">
                  <span>站点副标题</span>
                  <input value={siteSettings.subtitle} onChange={(event) => updateSiteSetting("subtitle", event.target.value)} />
                </label>
              </div>

              <label className="field">
                <span>站点描述</span>
                <textarea rows={3} value={siteSettings.description} onChange={(event) => updateSiteSetting("description", event.target.value)} />
              </label>

              <label className="field">
                <span>关键词</span>
                <input value={siteSettings.keywords} onChange={(event) => updateSiteSetting("keywords", event.target.value)} />
              </label>
            </section>

            <section className="editor-section">
              <div className="section-head">
                <h4>首页首屏</h4>
                <span>`Write clearly, publish calmly` 这一整块文案和字体风格都在这里调整。</span>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span>首页引导语</span>
                  <input value={siteSettings.heroKicker} onChange={(event) => updateSiteSetting("heroKicker", event.target.value)} />
                </label>
                <label className="field">
                  <span>首页主标题</span>
                  <input value={siteSettings.heroTitle} onChange={(event) => updateSiteSetting("heroTitle", event.target.value)} />
                </label>
              </div>

              <label className="field">
                <span>首页说明文字</span>
                <textarea
                  rows={3}
                  value={siteSettings.heroDescription}
                  onChange={(event) => updateSiteSetting("heroDescription", event.target.value)}
                />
              </label>

              <div className="form-grid">
                <label className="field">
                  <span>首页背景图文件</span>
                  <div className="inline-upload-row">
                    <button type="button" className="secondary-button" onClick={() => heroImageInputRef.current?.click()}>
                      {uploadingAsset ? "上传中..." : "选择背景图文件"}
                    </button>
                    <span className="inline-upload-hint">
                      {siteSettings.heroImage ? "已上传背景图，可直接保存。" : "上传后会自动用于首页首屏背景。"}
                    </span>
                  </div>
                </label>
                <label className="field">
                  <span>字体风格预设</span>
                  <select
                    value={siteSettings.fontPreset}
                    onChange={(event) => updateSiteSetting("fontPreset", event.target.value as FontPreset)}
                  >
                    {FONT_PRESET_OPTIONS.map((preset) => (
                      <option key={preset} value={preset}>
                        {FONT_PRESET_LABELS[preset]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {siteSettings.heroImage ? (
                <div className="preview-card">
                  <div className="preview-label">首页背景预览</div>
                  <div className="hero-preview" style={{ backgroundImage: `url(${siteSettings.heroImage})` }} />
                </div>
              ) : null}
            </section>

            <section className="editor-section">
              <div className="section-head">
                <h4>侧栏与作者信息</h4>
                <span>首页右侧的作者卡片和“关于站点”说明从这里改。</span>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>作者名</span>
                  <input value={siteSettings.authorName} onChange={(event) => updateSiteSetting("authorName", event.target.value)} />
                </label>
                <label className="field">
                  <span>关于站点文案</span>
                  <input value={siteSettings.sidebarAbout} onChange={(event) => updateSiteSetting("sidebarAbout", event.target.value)} />
                </label>
              </div>

              <label className="field">
                <span>作者头像文件</span>
                <div className="inline-upload-row">
                  <button type="button" className="secondary-button" onClick={() => avatarInputRef.current?.click()}>
                    {uploadingAsset ? "上传中..." : "选择头像文件"}
                  </button>
                  <span className="inline-upload-hint">
                    {siteSettings.authorAvatar ? "已上传头像，可直接保存。" : "支持 jpg、png、webp 等图片格式。"}
                  </span>
                </div>
              </label>

              {siteSettings.authorAvatar ? (
                <div className="preview-card avatar-preview-card">
                  <div className="preview-label">作者头像预览</div>
                  <div className="author-preview">
                    <img src={siteSettings.authorAvatar} alt={siteSettings.authorName || "作者头像"} className="author-preview-image" />
                    <div>
                      <strong>{siteSettings.authorName || "作者名"}</strong>
                      <p>{siteSettings.authorBio || "这里会显示作者简介。"}</p>
                    </div>
                  </div>
                </div>
              ) : null}

              <label className="field">
                <span>作者简介</span>
                <textarea rows={3} value={siteSettings.authorBio} onChange={(event) => updateSiteSetting("authorBio", event.target.value)} />
              </label>
            </section>

            <section className="editor-section">
              <div className="section-head">
                <h4>关于页</h4>
                <span>支持 Markdown，前台关于页会按同一套规则渲染。</span>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>关于页标题</span>
                  <input value={siteSettings.aboutTitle} onChange={(event) => updateSiteSetting("aboutTitle", event.target.value)} />
                </label>
                <label className="field">
                  <span>关于页内容</span>
                  <textarea rows={6} value={siteSettings.aboutContent} onChange={(event) => updateSiteSetting("aboutContent", event.target.value)} />
                </label>
              </div>
            </section>

            {error ? <p className="error">{error}</p> : null}
            {notice ? <p className="notice">{notice}</p> : null}

            <div className="form-actions">
              <button type="submit" disabled={siteSaving}>
                {siteSaving ? "保存中..." : "保存站点设置"}
              </button>
            </div>
          </form>
        </article>
      </div>
    );
  }

  function renderMainContent() {
    switch (activeView) {
      case "dashboard":
        return renderDashboard();
      case "articles":
        return renderArticlesManager();
      case "categories":
        return renderCategoriesManager();
      case "interactions":
      case "comments":
      case "notifications":
        return renderInteractions();
      case "system":
        return renderSystem();
      case "settings":
        return renderSettings();
      default:
        return renderDashboard();
    }
  }

  return (
    <main className="admin-shell">
      {!token ? (
        <section className="login-screen">
          <div className="login-panel">
            <div className="login-copy">
              <p className="eyebrow">YoungBlog Admin</p>
              <h1>后台管理系统</h1>
              <p className="lead">
                现在这版管理端会按 FlecBlog 的结构分成仪表盘、内容管理、互动管理和系统管理四大块，后续能力就沿着这个骨架继续扩。
              </p>
            </div>

            <form className="login-card" onSubmit={handleLogin}>
              <h2>登录</h2>
              <label className="field">
                <span>邮箱</span>
                <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="请输入邮箱" />
              </label>
              <label className="field">
                <span>密码</span>
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="请输入密码"
                />
              </label>
              {error ? <p className="error">{error}</p> : null}
              <button type="submit" disabled={loading}>
                {loading ? "登录中..." : "登录后台"}
              </button>
            </form>
          </div>
        </section>
      ) : (
        <section className="admin-frame">
          <aside className="admin-sidebar">
            <div className="sidebar-logo">Young 管理系统</div>
            <div className="sidebar-nav">
              {NAV_GROUPS.map((group) => {
                const isExpanded = expandedGroups[group.key];
                const isActiveGroup = group.items.some((item) => item.key === activeView);
                return (
                  <div key={group.key} className={isActiveGroup ? "nav-group active" : "nav-group"}>
                    <button className="nav-group-trigger" onClick={() => toggleGroup(group.key)}>
                      <div className="nav-group-label">
                        <span className="nav-icon">{group.icon}</span>
                        <span>{group.label}</span>
                      </div>
                      <span className="nav-arrow">{isExpanded ? "⌄" : "›"}</span>
                    </button>
                    {isExpanded ? (
                      <div className="nav-items">
                        {group.items.map((item) => (
                          <button
                            key={item.key}
                            className={activeView === item.key ? "nav-item active" : "nav-item"}
                            onClick={() => {
                              setActiveView(item.key);
                              if (item.key === "articles") {
                                setArticlePanelView("list");
                              }
                            }}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </aside>

          <div className="admin-main">
            <header className="admin-topbar">
              <div className="topbar-user">
                <div className="topbar-avatar">{userName.slice(0, 1)}</div>
                <div>
                  <strong>{userName}</strong>
                  <p>YoungBlog Super Admin</p>
                </div>
                <button className="topbar-logout" onClick={handleLogout}>
                  退出登录
                </button>
              </div>
            </header>

            <div className="admin-content">{renderMainContent()}</div>
          </div>
        </section>
      )}

      {coverCropDraft ? (
        <div className="cropper-backdrop" role="dialog" aria-modal="true" aria-label="文章封面裁剪">
          <div className="cropper-panel">
            <div className="cropper-copy">
              <p className="eyebrow">Cover Crop</p>
              <h3>调整文章封面取景</h3>
              <p className="lead">
                这里导出的封面会直接铺满文章模块右侧三分之一区域。拖动滑块，确定最终展示的画面重心。
              </p>
            </div>

            <div className="cover-crop-workspace">
              <div className="cover-crop-stage">
                <div className="cover-crop-frame">
                  <img
                    src={coverCropDraft.previewUrl}
                    alt="封面裁剪预览"
                    style={{
                      objectPosition: `${50 + coverCropDraft.offsetX / 2}% ${50 + coverCropDraft.offsetY / 2}%`,
                      transform: `scale(${coverCropDraft.zoom})`,
                    }}
                  />
                </div>
              </div>

              <div className="cover-crop-controls">
                <label className="field">
                  <span>缩放</span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.01"
                    value={coverCropDraft.zoom}
                    onChange={(event) =>
                      setCoverCropDraft((current) =>
                        current ? { ...current, zoom: Number(event.target.value) } : current,
                      )
                    }
                  />
                </label>

                <label className="field">
                  <span>左右位置</span>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={coverCropDraft.offsetX}
                    onChange={(event) =>
                      setCoverCropDraft((current) =>
                        current ? { ...current, offsetX: Number(event.target.value) } : current,
                      )
                    }
                  />
                </label>

                <label className="field">
                  <span>上下位置</span>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    step="1"
                    value={coverCropDraft.offsetY}
                    onChange={(event) =>
                      setCoverCropDraft((current) =>
                        current ? { ...current, offsetY: Number(event.target.value) } : current,
                      )
                    }
                  />
                </label>

                <div className="cropper-meta">
                  <span>
                    原图尺寸 {coverCropDraft.imageWidth} × {coverCropDraft.imageHeight}
                  </span>
                  <span>导出比例 4:5</span>
                </div>

                <div className="cropper-actions">
                  <button type="button" className="secondary-button" onClick={closeCoverCropper} disabled={uploadingAsset}>
                    取消
                  </button>
                  <button type="button" onClick={handleConfirmCoverCrop} disabled={uploadingAsset}>
                    {uploadingAsset ? "处理中..." : "确认裁剪并上传"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
