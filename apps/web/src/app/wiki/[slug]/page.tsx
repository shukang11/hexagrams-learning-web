import Link from "next/link";
import { notFound } from "next/navigation";
import { listWikiArticles } from "@/lib/wiki-content";
import { buildGroupView, groupsOf } from "@/lib/wiki-catalog";
import { WikiMarkdown } from "@/components/wiki/wiki-markdown";
import { MovingLinesWikiArticle, YinYangWikiArticle } from "@/components/wiki/wiki-mdx-articles";
import "@/styles/wiki-doc.css";
import "@/styles/wiki-interactive.css";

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

  const mdxBody =
    article.ext === "mdx"
      ? slug === "yin-yang"
        ? <YinYangWikiArticle />
        : slug === "moving-lines-evolution"
          ? <MovingLinesWikiArticle />
          : <WikiMarkdown content={article.body} />
      : null;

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
        {article.summary && <p className="doc-summary">{article.summary}</p>}
        {article.ext === "md" ? <WikiMarkdown content={article.body} /> : mdxBody}
        <nav className="doc-pager">
          {prev && <Link href={`/wiki/${prev.slug}/`}>← {prev.title}</Link>}
          {next && <Link href={`/wiki/${next.slug}/`}>{next.title} →</Link>}
        </nav>
      </article>
    </div>
  );
}
