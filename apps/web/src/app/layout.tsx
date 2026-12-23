import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ActivityTracker } from "@/components/activity-tracker";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "周易策问 · Hexagrams Learning",
  description: "易经起卦与研习。"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('hlw_theme')||localStorage.getItem('hlw_prototype_theme');var n=s==='zen-dark'||s==='dark'||s==='cyber-zen'?'zen-dark':'light';document.documentElement.setAttribute('data-theme',n);}catch(e){}})();`
          }}
        />
      </head>
      <body>
        <ThemeProvider attribute="data-theme" defaultTheme="light" enableSystem={false} themes={["light", "zen-dark"]} storageKey="hlw_theme">
          <ActivityTracker />
          <SiteHeader />
          <main className="app-main-viewport">{children}</main>
          <SiteFooter />
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
