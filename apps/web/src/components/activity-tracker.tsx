"use client";

/**
 * 页面访问埋点：只记 `/wiki` 与 `/gua` 两条学习动线。
 *
 * 为什么在 layout 挂一个「什么都渲染不出来」的组件：`page_view` 需要**停留时长**，
 * 而停留时长只有「进入」与「离开」两个时刻都拿到才算得出来。App Router 的页面组件
 * 在切页时不一定卸载（软导航会复用布局），所以监听 `pathname` 变化 + 页面隐藏事件，
 * 在两个时刻之间结算。
 *
 * SSR 安全：全部逻辑在 `useEffect` 里，服务端渲染时直接返回 null；
 * 首屏 HTML 与静态产物不受影响（`output: 'export'`）。
 */
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { appendLearningLog } from "@/lib/learning-log";

/** 记录范围：知识库与 64 卦速查。起卦与结果页有各自的独立事件。 */
const TRACKED_PREFIXES = ["/wiki", "/gua"];

function isTracked(pathname: string): boolean {
  return TRACKED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function recordPageView(path: string, durationMs: number): void {
  if (!isTracked(path)) return;
  try {
    appendLearningLog(window.localStorage, {
      type: "page_view",
      path,
      payload: { duration_ms: Math.max(0, Math.round(durationMs)) },
    });
  } catch {
    // 隐私模式 / 配额满：埋点不阻断浏览。
  }
}

export function ActivityTracker() {
  const pathname = usePathname();
  const openRef = useRef<{ path: string; startedAt: number } | null>(null);

  useEffect(() => {
    if (!isTracked(pathname)) return;

    openRef.current = { path: pathname, startedAt: Date.now() };

    // 结算一次并把当前段落「关掉」，避免 visibilitychange + pagehide 重复记两条。
    const flush = () => {
      const open = openRef.current;
      if (!open) return;
      openRef.current = null;
      recordPageView(open.path, Date.now() - open.startedAt);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flush();
    };

    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      // 切页／卸载时结算离开的那一页。
      flush();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pathname]);

  return null;
}
