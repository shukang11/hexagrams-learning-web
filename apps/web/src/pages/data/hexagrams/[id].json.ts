import type { APIRoute } from "astro";
import { getHexagramById } from "@hlw/data/detail";

// 客户端按需获取单卦详情的公开静态资产：
// 只允许 1..64（分享协议规范键），返回体含 slug；构建期由 getStaticPaths 预渲染成 64 个 json。
// 契约见 docs/topics/knowledge-model/data-pipeline.md（详细数据禁入 bundle、允许公开按需读取）。

export function getStaticPaths() {
  return Array.from({ length: 64 }, (_, i) => i + 1).map((id) => ({
    params: { id: String(id) }
  }));
}

export const GET: APIRoute = ({ params }) => {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1 || id > 64) {
    return new Response("Not Found", { status: 404 });
  }
  const detail = getHexagramById(id);
  if (!detail) {
    return new Response("Not Found", { status: 404 });
  }
  return new Response(JSON.stringify(detail), {
    headers: {
      "Content-Type": "application/json",
      // 无 hash URL：允许短时缓存，但内容更新后要等过期，故不用 immutable
      "Cache-Control": "public, max-age=3600"
    }
  });
};