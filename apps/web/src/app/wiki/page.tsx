import Link from "next/link";
import { buildGroupView } from "@/lib/wiki-catalog";
import { listWikiArticles } from "@/lib/wiki-content";
import "@/styles/wiki-doc.css";
import "@/styles/wiki-interactive.css";

/**
 * 「4 阶上手路线」卡：给第一次进来的读者一条**入口**，而不是又一份目录。
 *
 * 与下方五阶树的分工：
 *   - 路线卡回答「从哪儿开始、按什么顺序走」（四步，每步只给一两个必要入口）；
 *   - 五阶树是完整目录（`TREE_GROUPS`，按 order 全量列出）。
 * 两者刻意并存：树适合查阅，卡适合起步。四阶不替代五阶，也不能从树里推导出来。
 *
 * 链接必须指向真实存在的线上篇目（路由是动态的 `/wiki/[slug]`，死链不会被构建拦下，
 * 所以这一条只能靠写的时候核对；改 slug 时要同步改这里）。
 */
const ROADMAP = [
  {
    index: "①",
    name: "符号与五行底座",
    desc: "先认阴阳，再看五行怎么相生相克——后面所有推演都建在这两个模型上。",
    links: [
      { href: "/wiki/yin-yang/", label: "阴阳" },
      { href: "/wiki/wuxing/", label: "五行" },
    ],
  },
  {
    index: "②",
    name: "周期与爻位规律",
    desc: "把天干地支的周期，和六爻的位子、当位、中正对上。",
    links: [
      { href: "/wiki/ganzhi/", label: "天干地支" },
      { href: "/wiki/yao-wei-dangwei/", label: "爻位当位" },
    ],
  },
  {
    index: "③",
    name: "京房八宫系统过 64 卦",
    desc: "用八宫把 64 卦排成一张网：定宫、找世爻，再看卦与卦的关系。",
    links: [
      { href: "/wiki/ba-gong-shi-yao/", label: "八宫与世爻" },
      { href: "/gua/", label: "64 卦速查" },
    ],
  },
  {
    index: "④",
    name: "纳甲装卦进阶",
    desc: "给每一爻配上天干地支与六亲，进入真正可以断的盘。",
    links: [
      { href: "/wiki/na-jia/", label: "纳甲装卦" },
      { href: "/wiki/liu-qin-shen/", label: "六亲与六神" },
    ],
  },
] as const;

export default function WikiIndexPage() {
  const groups = buildGroupView(listWikiArticles());
  return (
    <div className="sa-container wiki-index-page">
      <h1>易道知识库</h1>
      <p>按学习路径组织的易学文档索引。</p>

      <nav className="wiki-roadmap" aria-label="四阶上手路线">
        <p className="wiki-roadmap-title">四阶上手路线</p>
        <ol className="wiki-roadmap-steps">
          {ROADMAP.map((step) => (
            <li key={step.index} className="wiki-roadmap-step">
              <span className="wiki-roadmap-index" aria-hidden="true">
                {step.index}
              </span>
              <div className="wiki-roadmap-body">
                <p className="wiki-roadmap-name">{step.name}</p>
                <p className="wiki-roadmap-desc">{step.desc}</p>
                <div className="wiki-roadmap-links">
                  {step.links.map((link) => (
                    <Link key={link.href} className="wiki-roadmap-link" href={link.href}>
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </nav>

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
