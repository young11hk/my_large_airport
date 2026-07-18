import type { Metadata } from "next";
import Link from "next/link";
import { getArticles, getCategories, getSiteConfig } from "@/lib/api";
import ClickableCard from "@/components/ClickableCard";
import HomeHero from "@/components/HomeHero";
import SidebarLayout from "@/components/SidebarLayout";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  return {
    title: `${site.title} | 首页`,
    description: site.description,
    keywords: site.keywords,
  };
}

export default async function HomePage() {
  const [site, categories, articles] = await Promise.all([getSiteConfig(), getCategories(), getArticles()]);
  const pinnedArticles = articles.filter((article) => article.isTop);
  const regularArticles = articles.filter((article) => !article.isTop);
  const heroTitle = site.heroTitle || site.title || "YoungBlog";
  const heroSubtitle = site.heroKicker || site.subtitle || "Write clearly, publish calmly";
  const heroDescription = site.heroDescription || site.description;
  const heroImage =
    site.heroImage ||
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80";

  return (
    <main>
      <HomeHero backgroundImage={heroImage} kicker={heroSubtitle} title={heroTitle} description={heroDescription} />

      <div className="shell home-body">
        <SidebarLayout
          main={
            <div className="home-flow">
              {pinnedArticles.length > 0 ? (
                <section className="panel module-card">
                  <div className="module-header">
                    <h3 className="module-title">置顶文章</h3>
                  </div>

                  <div className="article-list">
                    {pinnedArticles.map((article) => (
                      <ClickableCard
                        key={article.id}
                        href={`/posts/${article.slug}`}
                        className={article.coverImage ? "panel article-card home-article-card pinned-card article-card-with-cover" : "panel article-card home-article-card pinned-card"}
                        ariaLabel={`阅读文章：${article.title}`}
                      >
                        <div className="article-card-main">
                          <div className="article-card-copy">
                            <div className="meta">
                              <span className="top-badge">置顶</span>
                              {article.publishedAt} · {article.category?.name ?? "未分类"}
                            </div>
                            <h2>{article.title}</h2>
                            <p className="summary">{article.summary}</p>
                          </div>
                          <div className="home-article-footer">
                            <div className="tag-list">
                              {article.tags.map((tag) => (
                                <Link key={tag.id} href={`/tag/${tag.slug}`} className="tag-pill link-pill">
                                  #{tag.name}
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                        {article.coverImage ? (
                          <div className="article-card-cover">
                            <img src={article.coverImage} alt={article.title} />
                          </div>
                        ) : null}
                      </ClickableCard>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="article-list">
                {regularArticles.map((article) => (
                  <ClickableCard
                    key={article.id}
                    href={`/posts/${article.slug}`}
                    className={article.coverImage ? "panel article-card home-article-card article-card-with-cover" : "panel article-card home-article-card"}
                    ariaLabel={`阅读文章：${article.title}`}
                  >
                    <div className="article-card-main">
                      <div className="article-card-copy">
                        <div className="meta">
                          {article.publishedAt} · {article.category?.name ?? "未分类"}
                        </div>
                        <h2>{article.title}</h2>
                        <p className="summary">{article.summary}</p>
                      </div>
                      <div className="home-article-footer">
                        <div className="tag-list">
                          {article.tags.map((tag) => (
                            <Link key={tag.id} href={`/tag/${tag.slug}`} className="tag-pill link-pill">
                              #{tag.name}
                            </Link>
                            ))}
                        </div>
                      </div>
                    </div>
                    {article.coverImage ? (
                      <div className="article-card-cover">
                        <img src={article.coverImage} alt={article.title} />
                      </div>
                    ) : null}
                  </ClickableCard>
                ))}
              </section>
            </div>
          }
          sidebar={
            <>
              <div className="sidebar-card-block">
                <h3>作者信息</h3>
                <div className="author-card">
                  <div className="author-card-head">
                    {site.authorAvatar ? (
                      <img className="author-avatar author-avatar-image" src={site.authorAvatar} alt={site.authorName || "作者头像"} />
                    ) : (
                      <div className="author-avatar">{site.authorName.slice(0, 1)}</div>
                    )}
                    <strong className="author-name">{site.authorName}</strong>
                  </div>
                  <p className="sidebar-text author-bio">{site.authorBio}</p>
                </div>
              </div>

              <div className="sidebar-card-block">
                <h3>关于站点</h3>
                <p className="sidebar-text">{site.sidebarAbout}</p>
              </div>

              <div className="sidebar-card-block">
                <h3>内容导航</h3>
                <div className="side-list">
                  {categories.map((category) => {
                    const count = articles.filter((article) => article.category?.slug === category.slug).length;
                    return (
                      <Link key={category.id} className="side-link" href={`/categories/${category.slug}`}>
                        <span>{category.name}</span>
                        <span>{count} 篇</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="sidebar-card-block">
                <h3>站点信息</h3>
                <div className="stat-list">
                  <div className="stat-item">
                    <strong>{categories.length}</strong>
                    <span>内容模块</span>
                  </div>
                  <div className="stat-item">
                    <strong>{articles.length}</strong>
                    <span>文章总数</span>
                  </div>
                </div>
              </div>

              <div className="sidebar-card-block">
                <h3>阅读入口</h3>
                <div className="side-list">
                  <Link className="side-link" href="/categories">
                    <span>分类页</span>
                    <span>统一入口</span>
                  </Link>
                  <Link className="side-link" href="/tags">
                    <span>标签页</span>
                    <span>快速索引</span>
                  </Link>
                  <Link className="side-link" href="/about">
                    <span>关于页面</span>
                    <span>站点说明</span>
                  </Link>
                </div>
              </div>
            </>
          }
        />
      </div>
    </main>
  );
}
