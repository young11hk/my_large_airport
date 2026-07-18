import type { Metadata } from "next";
import { renderMarkdownToHtml } from "@youngblog/shared";
import { getArticle, getSiteConfig } from "@/lib/api";
import ScrollToTopOnMount from "@/components/ScrollToTopOnMount";
import SidebarLayout from "@/components/SidebarLayout";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  return {
    title: `${article.title} | YoungBlog`,
    description: article.summary,
    keywords: article.tags.map((tag) => tag.name),
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const [article, site] = await Promise.all([getArticle(slug), getSiteConfig()]);
  const html = renderMarkdownToHtml(article.content);
  const isPhotography = article.category?.slug === "photography";

  return (
    <main className="shell section-page article-page">
      <ScrollToTopOnMount />
      <SidebarLayout
        main={
          <article className={isPhotography ? "panel article-card photography-article" : "panel article-card"}>
            <div className="meta">
              {article.isTop ? <span className="top-badge">置顶</span> : null}
              {article.publishedAt} · {article.category?.name ?? "未分类"}
            </div>
            <h1>{article.title}</h1>
            <p className="summary">{article.summary}</p>
            <div
              className={isPhotography ? "content markdown-body photo-story" : "content markdown-body"}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </article>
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
              <h3>所属模块</h3>
              <p className="sidebar-text">{article.category?.name ?? "未分类"}</p>
            </div>
            <div className="sidebar-card-block">
              <h3>文章标签</h3>
              <div className="tag-list">
                {article.tags.map((tag) => (
                  <span key={tag.id} className="tag-pill">
                    #{tag.name}
                  </span>
                ))}
              </div>
            </div>
          </>
        }
      />
    </main>
  );
}
