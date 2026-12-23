import Link from "next/link";
import { LearningLogExportButton } from "@/components/learning-log-export";

export function SiteFooter() {
  return (
    <footer className="app-footer">
      <div className="sa-container footer-container">
        <nav className="footer-links" aria-label="页脚导航">
          <Link href="/start/">快速起卦</Link>
          <Link href="/gua/">64卦速查</Link>
          <Link href="/wiki/">知识文档</Link>
          <Link href="/about/">关于</Link>
          <a href="https://github.com/shukang11" rel="noopener noreferrer" target="_blank">
            联系我
          </a>
        </nav>
        <LearningLogExportButton />
      </div>
    </footer>
  );
}
