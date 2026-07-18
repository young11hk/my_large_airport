import assert from "node:assert/strict";
import { renderMarkdownToHtml } from "../src/index.ts";

const tableMarkdown = [
  "| 类名 | 文件路径 |",
  "|------|----------|",
  "| Course | Course/dto/Course.java |",
  "| Profession | Profession/domain/Profession.java |",
].join("\n");

const hrMarkdown = [
  "第一段",
  "",
  "---",
  "",
  "第二段",
].join("\n");

const mixedMarkdown = [
  "## 标题",
  "",
  "---",
  "",
  "| A | B |",
  "| - | - |",
  "| 1 | 2 |",
].join("\n");

const tableHtml = renderMarkdownToHtml(tableMarkdown);
assert.match(tableHtml, /<table>/, "应当把 Markdown 表格渲染成 <table>");
assert.match(tableHtml, /<thead>/, "表格应包含表头");
assert.match(tableHtml, /<tbody>/, "表格应包含表体");
assert.match(tableHtml, /<th>类名<\/th>/, "表头单元格应正确渲染");
assert.match(tableHtml, /<td>Course<\/td>/, "表格内容单元格应正确渲染");

const hrHtml = renderMarkdownToHtml(hrMarkdown);
assert.match(hrHtml, /<hr ?\/?>/, "独立的 --- 应渲染为分割线");

const mixedHtml = renderMarkdownToHtml(mixedMarkdown);
assert.match(mixedHtml, /<h2>标题<\/h2>/, "标题仍应正常渲染");
assert.match(mixedHtml, /<hr ?\/?>/, "混合内容中的 --- 应渲染为分割线");
assert.match(mixedHtml, /<table>/, "混合内容中的表格仍应渲染");

const imageHtml = renderMarkdownToHtml("![redrock](https://example.com/redrock.jpg)");
assert.match(imageHtml, /<figure class="image-block">/, "普通 Markdown 图片应渲染为 image-block");
assert.match(imageHtml, /<img src="https:\/\/example.com\/redrock\.jpg" alt="redrock"/, "图片 src 和 alt 应保留");

console.log("markdown regression checks passed");
