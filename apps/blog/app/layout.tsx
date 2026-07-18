import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { getFontTheme } from "@youngblog/shared";
import { getSiteConfig } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "YoungBlog",
  description: "A minimal personal blog scaffold rebuilt with TypeScript and Python.",
  keywords: ["YoungBlog", "博客", "技术文章", "摄影", "文学艺术"],
  icons: {
    icon: "/favicon-yb-500-lower.png",
    apple: "/favicon-yb-500-lower.png",
    shortcut: "/favicon-yb-500-lower.png",
  },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const site = await getSiteConfig();
  const theme = getFontTheme(site.fontPreset);
  const style = {
    "--font-body": theme.body,
    "--font-heading": theme.heading,
    "--font-ui": theme.ui,
  } as CSSProperties;

  return (
    <html lang="en">
      <body style={style}>
        <header className="topbar">
          <div className="shell topbar-inner">
            <Link href="/" className="brand">
              {site.title}
            </Link>
            <nav>
              <div className="topnav">
                <Link href="/">首页</Link>
                <Link href="/categories">分类</Link>
                <Link href="/tags">标签</Link>
                <Link href="/about">关于</Link>
              </div>
            </nav>
          </div>
        </header>
        {children}
        <footer className="shell footer">
          YoungBlog MVP: blog, admin, and API separated from day one.
        </footer>
      </body>
    </html>
  );
}
