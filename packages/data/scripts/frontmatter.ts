/**
 * frontmatter 解析器（纯函数，可单测）。
 *
 * 契约见 docs/topics/knowledge-model/nodes-and-links.md 与 data-pipeline.md。
 *
 * 支持子集（刻意保持最小，不引入 YAML 依赖以维持 edge 兼容）：
 *   k: v              标量
 *   k: [a, b]         行内数组
 *   k:                空值（该键不出现，等价于未写）
 *
 * **明确不支持**（不支持即报错，不静默降级）：
 *   - 嵌套结构（缩进子键）
 *   - 多行字符串 / 块标量
 *   - 注释（#）
 *
 * 已知限制：
 *   - 值以 `[` 开头且 `]` 结尾会被当作数组；如需字面量请用引号包裹（会被剥除）。
 */

export type FrontmatterValue = string | string[];
export interface FrontmatterResult {
  data: Record<string, FrontmatterValue>;
  body: string;
}

/** 归一化输入：去 BOM、统一行尾为 LF。 */
function normalize(raw: string): string {
  const noBom = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  return noBom.replace(/\r\n?/g, "\n");
}

/**
 * 解析 markdown frontmatter。
 *
 * 失败策略：**响亮失败**。若文本以 `---` 开头（说明作者意图写 frontmatter）
 * 但无法解析出合法块，抛错而非静默返回空 data —— 静默会产出错误数据且无提示。
 */
export function parseFrontmatter(raw: string): FrontmatterResult {
  const text = normalize(raw);

  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) {
    // 有 `---` 起始但没解析出块：这是错误，不是"没有 frontmatter"。
    if (/^---[ \t]*\n/.test(text)) {
      throw new Error("frontmatter 定界符存在但解析失败：需成对的 `---` 且独占一行");
    }
    return { data: {}, body: text };
  }

  const data: Record<string, FrontmatterValue> = {};
  for (const rawLine of m[1].split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    // 缩进行 = 嵌套结构，不支持 → 报错（防止静默拍平成顶层错键）
    if (/^\s+\S/.test(rawLine)) {
      throw new Error(`frontmatter 不支持嵌套结构：${line}`);
    }

    const kv = /^(\w+)\s*:\s*(.*)$/.exec(line);
    if (!kv) {
      throw new Error(`frontmatter 字段格式非法：${line}`);
    }
    const [, key, rawVal] = kv;
    const val = rawVal.trim();

    // 空值：键不出现（等价于未写）
    if (val === "") continue;

    let parsed: FrontmatterValue;
    if (val.startsWith("[") && val.endsWith("]")) {
      parsed = val.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
    } else {
      // 只剥除成对包裹的引号，不做全局删除（保留中文引号/撇号）
      parsed = /^(['"]).*\1$/.test(val) && val.length >= 2 ? val.slice(1, -1) : val;
    }
    data[key] = parsed;
  }

  return { data, body: text.slice(m[0].length) };
}
