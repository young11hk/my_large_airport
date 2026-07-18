import type { Metadata } from "next";
import { renderMarkdownToHtml } from "@youngblog/shared";
import { getSiteConfig } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteConfig();
  return {
    title: `关于 | ${site.title}`,
    description: site.aboutContent,
    keywords: site.keywords,
  };
}

export default async function AboutPage() {
  const site = await getSiteConfig();
  const html = renderMarkdownToHtml(site.aboutContent);

  return (
    <main className="shell section-page">
      <section className="section-header">
        <p className="section-eyebrow">关于页面</p>
        <h1>{site.aboutTitle}</h1>
        <p>{site.description}</p>
      </section>

      <article className="panel about-panel">
        <div className="content markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
      </article>
    </main>
  );
}
