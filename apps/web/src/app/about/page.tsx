import type { Metadata } from "next";
import { AboutPage } from "@/components/about/about-page";
import "@/styles/pages/about.css";

export const metadata: Metadata = {
  title: "关于本站 · 周易策问",
  description:
    "周易策问是什么、为谁而做、怎样完成一次起卦与 AI 参赞，以及我们的边界与隐私承诺。",
};

export default function Page() {
  return <AboutPage />;
}
