/**
 * 极简 Markdown → HTML 渲染器（构建期）。
 *
 * 只覆盖 `gua/` 内容规范白名单内实际用到的子集：
 *   标题 / 段落 / 加粗 / 行内代码 / 无序列表 / 表格 / 引用 / fenced code / 行内旁注
 *
 * 不引入 markdown 依赖（保持静态优先与边缘兼容，见 docs/topics/knowledge-model/content-standards.md）。
 * 未支持的语法按纯文本转义输出，不静默丢弃。
 *
 * ⚠️ 构建期专用：只被 `/wiki/[slug].astro` 的 SSG 前端调用，不进客户端 bundle。
 * 不要在浏览器脚本里 import 本模块（会拖入整表解析逻辑）。
 */
import { slugify } from "./wiki-content";

/** 白名单外的专用语法登记表：`（note：…）` → 旁注样式（见 content-standards.md）。 */
const INLINE_MARKERS: { pattern: RegExp; render: (inner: string) => string }[] = [
  {
    pattern: /（note：(.+?)）/g,
    render: (inner) => `<span class="md-note" title="注">${inner}</span>`
  }
];

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 行内渲染：先转义，再套用行内语法。 */
function renderInline(text: string): string {
  let s = escapeHtml(text);
  // 行内代码优先（保护其内容不被后续规则改写）
  const codes: string[] = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => {
    codes.push(c);
    return `\u0000CODE${codes.length - 1}\u0000`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  // 站内链接 [文本](/path) 与相对 md 链接；仅允许站内绝对路径渲染为 <a>
  s = s.replace(/\[([^\]]+)\]\((\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
  for (const m of INLINE_MARKERS) {
    s = s.replace(m.pattern, (_, inner) => m.render(inner));
  }
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
  return s;
}

/** 表格行 → 单元格数组 */
function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());
}

function isSeparatorRow(line: string): boolean {
  return /^\|[\s:|-]+\|$/.test(line.trim());
}

/** 渲染 Markdown 为 HTML 片段。 */
export function renderMarkdown(md: string): string {
  const lines = md.split("\n");
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // fenced code block
    const fence = /^```(\w*)\s*$/.exec(line);
    if (fence) {
      const lang = fence[1];
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        buf.push(lines[i]);
        i++;
      }
      i++; // 跳过结束 fence
      const cls = lang === "mermaid" ? ' class="md-mermaid" data-diagram="mermaid"' : "";
      out.push(`<pre${cls}><code>${escapeHtml(buf.join("\n"))}</code></pre>`);
      continue;
    }

    // 水平线
    if (/^---+\s*$/.test(line)) {
      out.push("<hr />");
      i++;
      continue;
    }

    // 标题
    const h = /^(#{1,6})\s+(.+)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const title = h[2].trim();
      out.push(`<h${level} id="${slugify(title)}">${renderInline(title)}</h${level}>`);
      i++;
      continue;
    }

    // 引用
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      out.push(`<blockquote>${renderInline(buf.join(" "))}</blockquote>`);
      continue;
    }

    // 表格
    if (line.trim().startsWith("|") && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
      const header = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${header.map((c) => `<th>${renderInline(c)}</th>`).join("")}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      out.push(`<div class="md-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // 无序列表
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ""));
        i++;
      }
      out.push(`<ul>${items.map((t) => `<li>${renderInline(t)}</li>`).join("")}</ul>`);
      continue;
    }

    // 空行
    if (!line.trim()) {
      i++;
      continue;
    }

    // 段落（连续非空行合并）
    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|>\s?|[-*]\s|\||```|---+\s*$)/.test(lines[i])
    ) {
      buf.push(lines[i]);
      i++;
    }
    out.push(`<p>${renderInline(buf.join(" "))}</p>`);
  }

  return out.join("\n");
}
