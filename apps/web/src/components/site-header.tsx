"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "总览首页" },
  { href: "/start/", label: "起卦策问" },
  { href: "/result/", label: "解卦看板" },
  { href: "/gua/", label: "64卦速查" },
  { href: "/wiki/", label: "知识文档" }
];

export function SiteHeader() {
  const pathname = usePathname();
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const sync = () => {
      const navbar = document.querySelector(".app-navbar");
      if (!navbar) return;
      const h = navbar.getBoundingClientRect().height;
      if (h > 0) document.documentElement.style.setProperty("--sa-navbar-height", `${h}px`);
    };
    sync();
    window.addEventListener("resize", sync, { passive: true });
    return () => window.removeEventListener("resize", sync);
  }, []);

  const theme = mounted ? resolvedTheme : "light";

  return (
    <header className="app-navbar">
      <div className="sa-container navbar-container">
        <Link href="/" className="app-brand">
          <div className="logo-seal">易</div>
          <div className="brand-title">周易策问</div>
        </Link>
        <nav className="app-nav-links" aria-label="全局导航">
          {navItems.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.replace(/\/$/, ""));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(isActive && "active")}
                data-label={item.label}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="theme-toggle-group" role="group" aria-label="主题切换">
          <button
            type="button"
            className={cn("theme-toggle-btn", theme === "light" && "active")}
            onClick={() => setTheme("light")}
          >
            ☀ 素宣
          </button>
          <button
            type="button"
            className={cn("theme-toggle-btn", theme === "zen-dark" && "active")}
            onClick={() => setTheme("zen-dark")}
          >
            ☯ 玄黑
          </button>
        </div>
      </div>
    </header>
  );
}
