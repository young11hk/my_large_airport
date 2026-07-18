import type { Metadata } from "next";
import Link from "next/link";
import { getArticles, getCategories, getSiteConfig } from "@/lib/api";
import ClickableCard from "@/components/ClickableCard";
import SidebarLayout from "@/components/SidebarLayout";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const currentCategory = categories.find((category) => category.slug === slug);
  return {
    title: `${currentCategory?.name ?? "分类"} | YoungBlog`,
    description: `浏览 ${currentCategory?.name ?? "分类"} 模块下的文章。`,
  };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [categories, articles, site] = await Promise.all([getCategories(), getArticles({ category: slug }), getSiteConfig()]);
  const currentCategory = categories.find((category) => category.slug === slug);

  return (
    <main className="shell section-page">
      <section className="section-header">
        <p className="section-eyebrow">内容模块</p>
        <h1>{currentCategory?.name ?? "分类"}</h1>
        <p>这里集中展示该模块下的文章，首页负责概览，分类页负责展开阅读。</p>
      </section>

      <SidebarLayout
        main={
          <div className="article-list">
            {articles.map((article) => (
              <ClickableCard
                key={article.id}
                href={`/posts/${article.slug}`}
                className={article.coverImage ? "panel article-card article-card-with-cover" : "panel article-card"}
                ariaLabel={`阅读文章：${article.title}`}
              >
                <div className="article-card-copy">
                  <div className="meta">
                    {article.isTop ? <span className="top-badge">置顶</span> : null}
                    {article.publishedAt}
                  </div>
                  <h2>{article.title}</h2>
                  <p className="summary">{article.summary}</p>
                </div>
                {article.coverImage ? (
                  <div className="article-card-cover">
                    <img src={article.coverImage} alt={article.title} />
                  </div>
                ) : null}
              </ClickableCard>
            ))}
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
            <h3>所有模块</h3>
            <div className="side-list">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  className={category.slug === slug ? "side-link active" : "side-link"}
                  href={`/categories/${category.slug}`}
                >
                  {category.name}
                </Link>
              ))}
            </div>
            <Link className="back-link" href="/">
              返回首页总览
            </Link>
            <Link className="back-link" href="/categories">
              返回分类入口
            </Link>
          </>
        }
      />
    </main>
  );
}
