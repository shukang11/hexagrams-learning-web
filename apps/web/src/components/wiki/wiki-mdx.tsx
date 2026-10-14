import { MDXRemote } from "next-mdx-remote/rsc";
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
 */
export async function WikiMdx({ content }: { content: string }) {
  return (
    <article className="doc-body doc-body--mdx">
      <MDXRemote source={content} components={wikiMdxComponents} />
    </article>
  );
}
