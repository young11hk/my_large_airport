import type { Metadata } from "next";
import Link from "next/link";
import { getTags } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "标签 | YoungBlog",
  description: "按标签浏览 YoungBlog 的文章内容。",
};

export default async function TagsPage() {
  const tags = await getTags();

  return (
    <main className="shell section-page">
      <section className="section-header">
        <p className="section-eyebrow">标签页</p>
        <h1>标签导航</h1>
        <p>保留类似 FlecBlog 的内容索引思路，用标签帮助读者快速切换阅读入口。</p>
      </section>

      <section className="panel tags-page">
        <div className="tag-grid">
          {tags.map((tag) => (
            <Link key={tag.id} href={`/tag/${tag.slug}`} className="tag-card">
              #{tag.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
