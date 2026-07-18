export type FontPreset = "classicSerif" | "editorialSerif" | "modernSans"

export type SiteConfig = {
  title: string
  subtitle: string
  description: string
  keywords: string
  aboutTitle: string
  aboutContent: string
  authorName: string
  authorBio: string
  authorAvatar: string
  heroImage: string
  heroKicker: string
  heroTitle: string
  heroDescription: string
  sidebarAbout: string
  fontPreset: FontPreset
}

export type Category = {
  id: number
  name: string
  slug: string
}

export type Tag = {
  id: number
  name: string
  slug: string
}

export type ArticleSummary = {
  id: number
  title: string
  slug: string
  summary: string
  publishedAt: string
  isTop: boolean
  coverImage: string
  category: Category | null
  tags: Tag[]
}

export type ArticleDetail = ArticleSummary & {
  content: string
}

export type LoginResponse = {
  access_token: string
  user_name: string
}

export type ArticleInput = {
  title: string
  slug: string
  summary: string
  content: string
  publishedAt: string
  isTop: boolean
  coverImage: string
  categoryId: number | null
  tagIds: number[]
}

export type CategoryInput = {
  name: string
  slug: string
}

export type SiteConfigInput = {
  title: string
  subtitle: string
  description: string
  keywords: string
  aboutTitle: string
  aboutContent: string
  authorName: string
  authorBio: string
  authorAvatar: string
  heroImage: string
  heroKicker: string
  heroTitle: string
  heroDescription: string
  sidebarAbout: string
  fontPreset: FontPreset
}

export const FONT_PRESET_LABELS: Record<FontPreset, string> = {
  classicSerif: "温润衬线",
  editorialSerif: "编辑部衬线",
  modernSans: "现代无衬线",
}

export function getFontTheme(fontPreset: FontPreset) {
  switch (fontPreset) {
    case "editorialSerif":
      return {
        body: "\"Palatino Linotype\", \"Book Antiqua\", Palatino, serif",
        heading: "\"Iowan Old Style\", \"Palatino Linotype\", serif",
        ui: "\"Times New Roman\", Georgia, serif",
      }
    case "modernSans":
      return {
        body: "\"Trebuchet MS\", \"Segoe UI\", sans-serif",
        heading: "\"Avenir Next\", \"Trebuchet MS\", sans-serif",
        ui: "\"Segoe UI\", \"Helvetica Neue\", sans-serif",
      }
    case "classicSerif":
    default:
      return {
        body: "Georgia, \"Times New Roman\", serif",
        heading: "Georgia, \"Times New Roman\", serif",
        ui: "\"Palatino Linotype\", Georgia, serif",
      }
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;")
}

function renderInlineMarkdown(value: string): string {
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
}

function isTableDividerRow(value: string): boolean {
  return /^\|?(?:\s*:?-{1,}:?\s*\|)+\s*:?-{1,}:?\s*\|?$/.test(value)
}

function isTableRow(value: string): boolean {
  return /^\|?.+\|.+\|?$/.test(value)
}

function parseTableCells(value: string): string[] {
  return value
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim())
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n")
  const html: string[] = []
  const paragraphBuffer: string[] = []
  let inCodeBlock = false
  let codeLanguage = ""
  let codeBuffer: string[] = []
  let listMode: "ul" | "ol" | null = null
  let listItems: string[] = []

  function flushParagraph() {
    if (paragraphBuffer.length === 0) return
    html.push(`<p>${paragraphBuffer.map((line) => renderInlineMarkdown(line)).join("<br />")}</p>`)
    paragraphBuffer.length = 0
  }

  function flushList() {
    if (!listMode || listItems.length === 0) return
    html.push(`<${listMode}>${listItems.join("")}</${listMode}>`)
    listMode = null
    listItems = []
  }

  function flushCode() {
    if (!inCodeBlock) return
    const languageLabel = codeLanguage ? `<span class="code-window-language">${escapeHtml(codeLanguage)}</span>` : ""
    html.push(
      `<div class="code-window"><div class="code-window-bar"><span class="code-window-dots"><i></i><i></i><i></i></span>${languageLabel}</div><pre><code>${escapeHtml(codeBuffer.join("\n"))}</code></pre></div>`,
    )
    inCodeBlock = false
    codeLanguage = ""
    codeBuffer = []
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (line.startsWith("```")) {
      flushParagraph()
      flushList()
      if (inCodeBlock) {
        flushCode()
      } else {
        inCodeBlock = true
        codeLanguage = line.slice(3).trim()
      }
      continue
    }

    if (inCodeBlock) {
      codeBuffer.push(line)
      continue
    }

    const trimmed = line.trim()
    if (!trimmed) {
      flushParagraph()
      flushList()
      continue
    }

    if (/^([-*_])(?:\s*\1){2,}$/.test(trimmed)) {
      flushParagraph()
      flushList()
      html.push("<hr />")
      continue
    }

    if (trimmed === ":::photo") {
      flushParagraph()
      flushList()
      const photoLines: string[] = []
      index += 1
      while (index < lines.length && lines[index].trim() !== ":::") {
        photoLines.push(lines[index].trim())
        index += 1
      }
      const [imageUrl = "", ...captionLines] = photoLines.filter(Boolean)
      const caption = captionLines.join(" ")
      if (imageUrl) {
        html.push(
          `<figure class="photo-card"><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(caption || "photo")}" /><figcaption>${renderInlineMarkdown(caption || "Photo note")}</figcaption></figure>`,
        )
      }
      continue
    }

    if (trimmed === ":::gallery") {
      flushParagraph()
      flushList()
      const items: string[] = []
      index += 1
      while (index < lines.length && lines[index].trim() !== ":::") {
        const raw = lines[index].trim()
        if (raw) {
          const [imageUrl, ...captionParts] = raw.split("|")
          if (imageUrl?.trim()) {
            const caption = captionParts.join("|").trim()
            items.push(
              `<figure class="gallery-item"><img src="${escapeHtml(imageUrl.trim())}" alt="${escapeHtml(caption || "gallery photo")}" />${
                caption ? `<figcaption>${renderInlineMarkdown(caption)}</figcaption>` : ""
              }</figure>`,
            )
          }
        }
        index += 1
      }
      if (items.length > 0) {
        html.push(`<div class="photo-gallery">${items.join("")}</div>`)
      }
      continue
    }

    const imageMatch = trimmed.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/)
    if (imageMatch) {
      flushParagraph()
      flushList()
      const alt = imageMatch[1].trim()
      html.push(`<figure class="image-block"><img src="${escapeHtml(imageMatch[2])}" alt="${escapeHtml(alt)}" />${alt ? `<figcaption>${renderInlineMarkdown(alt)}</figcaption>` : ""}</figure>`)
      continue
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/)
    if (headingMatch) {
      flushParagraph()
      flushList()
      const level = headingMatch[1].length
      html.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`)
      continue
    }

    if (isTableRow(trimmed) && index + 1 < lines.length && isTableDividerRow(lines[index + 1].trim())) {
      flushParagraph()
      flushList()
      const headerCells = parseTableCells(trimmed)
      const bodyRows: string[] = []
      index += 2
      while (index < lines.length) {
        const nextTrimmed = lines[index].trim()
        if (!nextTrimmed) break
        if (!isTableRow(nextTrimmed) || isTableDividerRow(nextTrimmed)) {
          index -= 1
          break
        }

        const cells = parseTableCells(nextTrimmed)
        bodyRows.push(`<tr>${cells.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join("")}</tr>`)
        index += 1
      }

      html.push(
        `<table><thead><tr>${headerCells.map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`).join("")}</tr></thead>${
          bodyRows.length > 0 ? `<tbody>${bodyRows.join("")}</tbody>` : ""
        }</table>`,
      )
      continue
    }

    const quoteMatch = trimmed.match(/^>\s?(.*)$/)
    if (quoteMatch) {
      flushParagraph()
      flushList()
      html.push(`<blockquote><p>${renderInlineMarkdown(quoteMatch[1])}</p></blockquote>`)
      continue
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.*)$/)
    if (ulMatch) {
      flushParagraph()
      if (listMode && listMode !== "ul") flushList()
      listMode = "ul"
      listItems.push(`<li>${renderInlineMarkdown(ulMatch[1])}</li>`)
      continue
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/)
    if (olMatch) {
      flushParagraph()
      if (listMode && listMode !== "ol") flushList()
      listMode = "ol"
      listItems.push(`<li>${renderInlineMarkdown(olMatch[1])}</li>`)
      continue
    }

    paragraphBuffer.push(trimmed)
  }

  flushParagraph()
  flushList()
  flushCode()

  return html.join("")
}

export function countMarkdownWords(markdown: string): number {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/:::(photo|gallery)[\s\S]*?:::/g, " ")
    .replace(/[#>*`\-\[\]\(\)!]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length
}
