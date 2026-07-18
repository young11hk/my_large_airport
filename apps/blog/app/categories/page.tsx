import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "分类 | YoungBlog",
  description: "浏览 YoungBlog 的所有分类，并进入对应分类页继续阅读。",
};

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <main className="shell section-page">
      <section className="section-header">
        <p className="section-eyebrow">分类页</p>
        <h1>所有分类</h1>
        <p>点进任意分类后，你还可以在分类页右侧继续切换其他分类。</p>
      </section>

      <section className="panel tags-page">
        <div className="tag-grid">
          {categories.map((category) => (
            <Link key={category.id} href={`/categories/${category.slug}`} className="tag-card">
              {category.name}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
