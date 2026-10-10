import Link from "next/link";
import { buildGroupView } from "@/lib/wiki-catalog";
import { listWikiArticles } from "@/lib/wiki-content";
import "@/styles/wiki-doc.css";
import "@/styles/wiki-interactive.css";

export default function WikiIndexPage() {
  const groups = buildGroupView(listWikiArticles());
  return (
    <div className="sa-container wiki-index-page">
      <h1>易道知识库</h1>
      <p>按学习路径组织的易学文档索引。</p>
      {groups.map((group) => (
        <section key={group.key} className="wiki-group-block">
          <h2>{group.title}</h2>
          <ul>
            {group.items.map((a) => (
              <li key={a.slug}>
                <Link href={`/wiki/${a.slug}/`}>{a.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
