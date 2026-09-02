import type { HexagramDetail } from "@hlw/core";

// 客户端按需加载器：从 /data/hexagrams/{id}.json 公开静态资产获取单卦详情。
// 设计要点（评审确认）：
//   - id 是分享协议规范键，结果页零映射、零额外加载（返回体含 slug 供展示/链接）；
//   - 相同 id 只请求一次（Promise 级去重），失败回退 null 由调用方补占位；
//   - 路径用 BASE_URL 拼接，防子路径部署挂。

const cache = new Map<number, Promise<HexagramDetail | null>>();

function detailUrl(id: number): string {
  const base = import.meta.env.BASE_URL ?? "/";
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