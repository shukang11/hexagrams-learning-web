import type { HexagramDetail } from "@hlw/core";
import { parseXiang } from "./gua-detail-helper";

// 客户端按需加载器：从 /data/hexagrams/{id}.json 公开静态资产获取单卦详情。
// 设计要点（评审确认）：
//   - id 是分享协议规范键，结果页零映射、零额外加载（返回体含 slug 供展示/链接）；
//   - 相同 id 只请求一次（Promise 级去重），失败回退 null 由调用方补占位；
//   - 路径用 BASE_URL 拼接，防子路径部署挂。

const cache = new Map<number, Promise<HexagramDetail | null>>();

function detailUrl(id: number): string {
  const base = (typeof process !== "undefined" && process.env.NEXT_PUBLIC_BASE_PATH) || "";
  const root = base.endsWith("/") ? base.slice(0, -1) : base;
  return `${root}/data/hexagrams/${id}.json`;
}

function validate(json: unknown, id: number): HexagramDetail | null {
  if (!json || typeof json !== "object") return null;
  const d = json as Record<string, unknown>;
  if (
    d.id !== id ||
    typeof d.slug !== "string" ||
    typeof d.name !== "string" ||
    typeof d.guaci !== "string" ||
    !Array.isArray(d.yaoci)
  ) {
    return null;
  }
  return json as unknown as HexagramDetail;
}

export function fetchHexagramDetail(id: number): Promise<HexagramDetail | null> {
  const inFlight = cache.get(id);
  if (inFlight) return inFlight;
  const pending = fetch(detailUrl(id))
    .then((res) => (res.ok ? res.json() : null))
    .then((json) => validate(json, id))
    .catch(() => null);
  cache.set(id, pending);
  return pending;
}

/**
 * 从 detail.xiang 中提取「大象」一句。
 *
 * `xiang` 是带 Markdown 强调的正文（`**大象**：…` 后跟 `**小象**：- 爻…` 列表），
 * 由 `gua/` 真源直接生成。结果页只需大象一句，而 `lib/markdown.ts` 是构建期模块
 * （不进客户端 bundle），因此复用已有的 `parseXiang` 做结构化提取，
 * 而不是把整块 Markdown 塞进 `textContent`——否则用户会看到字面的 `**大象**：` 与 `- ` 列表符。
 *
 * 解析不出大象时回落空串，由调用方补占位。
 */
export function extractDaxiang(xiang: string | undefined | null): string {
  if (!xiang) return "";
  return parseXiang(xiang).daxiang;
}