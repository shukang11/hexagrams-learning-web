/**
 * 答题埋点的唯一出口：把「做了一道题」写进本地学习日志。
 *
 * 单独成文件的原因：三个壳都要写同一形状的事件，而日志模块要能在浏览器之外被单测。
 * 这里把 `window` 与 `localStorage` 的可用性判断集中一次——壳里不再各自 try/catch。
 *
 * 日志是附加价值：任何失败都必须静默降级，不能影响判题与页面交互。
 */
import { appendLearningLog } from "@/lib/learning-log";

export interface DrillSubmitInput {
  drillId: string;
  /** 题面摘要（人可读，如「泰 · 坤上 乾下」） */
  item: string;
  /** 逐位判定里答对的位数 */
  correct: number;
  total: number;
  /** 错选的位置／选项标签 */
  wrong: string[];
}

export function trackDrillSubmit(input: DrillSubmitInput): void {
  if (typeof window === "undefined") return;
  try {
    appendLearningLog(window.localStorage, {
      type: "drill_submit",
      path: window.location.pathname,
      target_id: input.drillId,
      payload: {
        item: input.item,
        correct: input.correct,
        total: input.total,
        all_correct: input.correct === input.total,
        wrong: input.wrong,
      },
    });
  } catch {
    // 隐私模式 / 配额满 / SSR：埋点永远不阻断答题。
  }
}
