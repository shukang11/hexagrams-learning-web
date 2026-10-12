# 周易策问 · hexagrams-learning-web

面向 AI 工具用户的易经起卦与研习站点（Next.js 静态导出）。产品说明见 [docs/topics/overview/00-index.md](docs/topics/overview/00-index.md)，开发入口见 [AGENTS.md](AGENTS.md)。

## 本地

```bash
bun install
bun run dev      # 开发
bun run check    # 测试 + 生产构建
```

## 手动发版（Cloudflare Pages）

1. 本地执行 `bun run build`，产物在 `apps/web/out/`。
2. 在 Cloudflare **Workers & Pages** 中上传该目录，或使用你惯用的 `wrangler pages deploy`（由你本地触发，仓库内不绑定自动部署亦可）。
3. **Web Analytics（可选）**：在项目 **Metrics → Web Analytics → Enable** 即可；由 Cloudflare 在部署后注入统计脚本，**无需改本仓库**。查看数据在 [Web Analytics](https://dash.cloudflare.com/?to=/:account/web-analytics) 控制台。

## 维护者

- GitHub：[shukang11](https://github.com/shukang11)
- 源码仓库：[hexagrams-learning-web](https://github.com/shukang11/hexagrams-learning-web)
