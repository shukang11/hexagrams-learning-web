import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="app-footer">
      <div className="sa-container footer-container">
        <div className="footer-meta">
          <span>静态优先 · 本地隐私优先 · 易学研习实验场</span>
          <span className="footer-dot"> · </span>
          <span>Bun + Next.js + Cloudflare Pages</span>
        </div>
        <div className="footer-links">
          <Link href="/start/">快速起卦</Link>
          <Link href="/gua/">64卦速查</Link>
          <Link href="/wiki/">知识文档</Link>
        </div>
      </div>
    </footer>
  );
}
