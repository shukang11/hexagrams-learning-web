import { MDXRemote } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import { wikiMdxComponents } from "@/components/wiki/mdx-components";

/**
 * 渲染 `gua/*.mdx` 正文的唯一入口。
 *
 * **单一真源**：正文只存在于 `gua/`，本组件在构建期（`output: 'export'`）于服务端编译，
 * 不复制正文、不维护第二份等价内容。
 *
 * 免 import：MDX 里直接写 `<YinYangBalance />` 等标签，由 `wikiMdxComponents` 注入，
 * 内容作者无需写任何 `import`（登记表见 content-standards 的专用语法登记制）。
 *
 * 交互组件（"use client"）作为子节点传给 MDXRemote 是不允许的——但这里 `components`
 * 走的是 MDXProvider 映射，客户端组件在服务端渲染为占位、浏览器端水合，
 * 因此 `YaoSandbox` / `YinYangBalance` / `WuxingCycle` 可正常工作。
 *
 * **remark-gfm 是必需的，不是顺手加的**：`.md` 走自研渲染器（`web-shared/src/markdown.ts`），
 * 它自带表格分支；而 MDX 默认只认 CommonMark，**不含 GFM 表格**。
 * 缺了它，正文里的表格会静默降级为「带字面 `|` 的段落」——构建与全部测试都是绿的，
 * 只有人去看页面才发现。2026-10-14 写教学节 3.5（形态：表 + 练）时踩到并修掉。
 * 「表 + 练」形态的正文必须是 `.mdx`（要挂答题组件），所以表格支持必须落在这一侧。
 * 守卫见 `scripts/wiki-single-source.test.ts`（正文用到的 GFM 语法 ↔ 渲染器能力对账）。
 */
export async function WikiMdx({ content }: { content: string }) {
  return (
    <article className="doc-body doc-body--mdx">
      <MDXRemote
        source={content}
        components={wikiMdxComponents}
        options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
      />
    </article>
  );
}
