import type { Metadata } from "next";
import Link from "next/link";
import { getArticles, getTag } from "@/lib/api";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tag = await getTag(slug);
  return {
    title: `#${tag.name} | YoungBlog`,
    description: `浏览标签 ${tag.name} 下的文章。`,
  };
}

export default async function TagPage({ params }: Props) {
  const { slug } = await params;
  const [tag, articles] = await Promise.all([getTag(slug), getArticles({ tag: slug })]);

  return (
    <main className="shell section-page">
      <section className="section-header">
        <p className="section-eyebrow">标签文章</p>
        <h1>#{tag.name}</h1>
        <p>这里展示所有与当前标签相关的文章，适合从兴趣点而不是栏目进入阅读。</p>
      </section>

      <section className="article-list">
        {articles.map((article) => (
          <article key={article.id} className="panel article-card">
            <div className="meta">
              {article.publishedAt} · {article.category?.name ?? "未分类"}
            </div>
            <h2>
              <Link href={`/posts/${article.slug}`}>{article.title}</Link>
            </h2>
            <p className="summary">{article.summary}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
