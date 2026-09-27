// 起卦台（/start）客户端公共 DOM 辅助。
// 从 pages/start.astro 抽出：原先同一套「取值 + 容错」写法在四个模式面板里各抄一遍。

/** 按 id 取元素；缺失返回 null（模板并非所有布局都渲染全部面板）。 */
export function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

/** 按 id 取输入框的当前值（缺失时为空串，交给调用方判空）。 */
export function inputValue(id: string): string {
  return byId<HTMLInputElement>(id)?.value ?? "";
}

/**
 * 六个爻位（初爻=1 … 上爻=6）的统一遍历。
 * 手动排爻、铜钱画板、爻题文案都按同一爻位序推进，集中一处避免各自写 `for 1..6`。
 */
export const LINE_POSITIONS = [1, 2, 3, 4, 5, 6] as const;
