import { describe, expect, it } from "bun:test";
import { renderMarkdown } from "./markdown";
import { slugify } from "./learn-content";

describe("renderMarkdown", () => {
  it("段落与续行合并", () => {
    expect(renderMarkdown("第一行\n续行")).toBe("<p>第一行 续行</p>");
  });

  it("标题带锚点 id，中文保留", () => {
    expect(renderMarkdown("## 核心定义")).toBe('<h2 id="核心定义">核心定义</h2>');
  });

  it("加粗与行内代码", () => {
    expect(renderMarkdown("**粗** 与 `code`")).toBe("<p><strong>粗</strong> 与 <code>code</code></p>");
  });

  it("行内代码内的星号不被当作加粗", () => {
    expect(renderMarkdown("`a**b**c`")).toBe("<p><code>a**b**c</code></p>");
  });

  it("无序列表", () => {
    expect(renderMarkdown("- 甲\n- 乙")).toBe("<ul><li>甲</li><li>乙</li></ul>");
  });

  it("表格渲染", () => {
    const html = renderMarkdown("| A | B |\n| --- | --- |\n| 1 | 2 |");
    expect(html).toContain("<table>");
    expect(html).toContain("<th>A</th>");
    expect(html).toContain("<td>2</td>");
  });

  it("表格分隔行不会被当成水平线或表格内容", () => {
    const html = renderMarkdown("| A |\n| --- |\n| 1 |");
    expect(html).not.toContain("<hr");
    expect(html).toContain("<td>1</td>");
  });

  it("独立 --- 渲染为水平线", () => {
    expect(renderMarkdown("上文\n\n---\n\n下文")).toContain("<hr />");
  });

  it("引用块", () => {
    expect(renderMarkdown("> 一句话概述")).toBe("<blockquote>一句话概述</blockquote>");
  });

  it("fenced code 原样保留且不解释 markdown", () => {
    const html = renderMarkdown("```text\n**不粗** <tag>\n```");
    expect(html).toContain("<pre><code>");
    expect(html).toContain("**不粗** &lt;tag&gt;");
  });

  it("mermaid 块登记为待渲染容器（不报错、不丢失）", () => {
    const html = renderMarkdown("```mermaid\ngraph TD; A-->B;\n```");
    expect(html).toContain('data-diagram="mermaid"');
    expect(html).toContain("graph TD; A--&gt;B;");
  });

  it("行内旁注 （note：…） 渲染为旁注样式", () => {
    expect(renderMarkdown("文（note：补充）末")).toBe('<p>文<span class="md-note" title="注">补充</span>末</p>');
  });

  it("站内绝对路径链接渲染为 a，相对 md 链接不渲染", () => {
    expect(renderMarkdown("[看](/gua)")).toBe('<p><a href="/gua">看</a></p>');
    expect(renderMarkdown("[乾](../../../gua/03_64卦/01_乾.md)")).toBe(
      "<p>[乾](../../../gua/03_64卦/01_乾.md)</p>"
    );
  });

  it("HTML 被转义（防注入）", () => {
    expect(renderMarkdown("<script>alert(1)</script>")).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>"
    );
  });
});

describe("slugify", () => {
  it("中文标题保留汉字", () => {
    expect(slugify("核心定义")).toBe("核心定义");
  });

  it("混合内容转连字符并去除首尾", () => {
    expect(slugify("阴阳 in 卦里")).toBe("阴阳-in-卦里");
  });
});
