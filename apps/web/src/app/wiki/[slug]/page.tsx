import Link from "next/link";
import { notFound } from "next/navigation";
import { listWikiArticles } from "@/lib/wiki-content";
import { buildGroupView, groupsOf } from "@/lib/wiki-catalog";
import { WikiMarkdown } from "@/components/wiki/wiki-markdown";
import { WikiMdx } from "@/components/wiki/wiki-mdx";
import "@/styles/wiki-doc.css";
import "@/styles/wiki-interactive.css";

/** 难度枚举 → 显示标记（见 docs/topics/learning-path/lesson-format.md）。 */
const DIFFICULTY_LABEL: Record<string, string> = {
  intro: "● 入门",
  advanced: "◐ 进阶",
  applied: "○ 应用",
};

/** 头部元信息条：所属阶 · 预计用时 · 难度。值缺失时整项不显示。 */
function LessonMeta({
  minutes,
  difficulty,
  groupTitle,
}: {
  minutes?: number;
  difficulty?: string;
  groupTitle?: string;
}) {
  const items = [
    groupTitle,
    minutes ? `${minutes} 分钟` : null,
    difficulty ? (DIFFICULTY_LABEL[difficulty] ?? difficulty) : null,
  ].filter((x): x is string => Boolean(x));

  if (items.length === 0) return null;

  return (
    <p className="doc-meta">
      {items.map((item, i) => (
        <span key={item}>
          {i > 0 && <span className="doc-meta-sep">·</span>}
          {item}
        </span>
      ))}
    </p>
  );
}

export function generateStaticParams() {
  return listWikiArticles().map((a) => ({ slug: a.slug }));
}

export default async function WikiArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = listWikiArticles().find((a) => a.slug === slug);
  if (!article) notFound();

  const groups = groupsOf(article);
  const treeGroups = buildGroupView(listWikiArticles());
  const all = listWikiArticles();
  const idx = all.findIndex((a) => a.slug === slug);
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx < all.length - 1 ? all[idx + 1] : null;

  // 正文真源只有一个：`gua/` 的 Markdown / MDX。
  // `.mdx` 在构建期由服务端编译（免 import 组件映射），`.md` 走轻量渲染器。
  // 不再按 slug 硬编码预渲染组件——那会让正文出现第二份真源。
  const body = article.ext === "mdx" ? <WikiMdx content={article.body} /> : <WikiMarkdown content={article.body} />;

  return (
    <div className="sa-container wiki-article-layout">
      <aside className="wiki-sidebar">
        {treeGroups.map((g) => (
          <div key={g.key}>
            <strong>{g.title}</strong>
            <ul>
              {g.items.map((a) => (
                <li key={a.slug}>
                  <Link href={`/wiki/${a.slug}/`} className={a.slug === slug ? "active" : ""}>{a.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </aside>
      <article className="wiki-article-main">
        <nav className="doc-crumb">
          <Link href="/wiki/">知识库</Link>
          {groups.length > 0 && <span> / {groups.map((g) => g.title).join(" · ")}</span>}
        </nav>
        <h1>{article.title}</h1>
        <LessonMeta
          minutes={article.estimatedMinutes}
          difficulty={article.difficulty}
          groupTitle={groups[0]?.title}
        />
        {article.summary && <p className="doc-summary">{article.summary}</p>}
        {body}
        <nav className="doc-pager">
          {prev && <Link href={`/wiki/${prev.slug}/`}>← {prev.title}</Link>}
          {next && <Link href={`/wiki/${next.slug}/`}>{next.title} →</Link>}
        </nav>
      </article>
    </div>
  );
}
