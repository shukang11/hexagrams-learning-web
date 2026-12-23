# 周易策问 · hexagrams-learning-web

面向 AI 工具用户的易经起卦与研习站点（Next.js 静态导出）。产品说明见 [docs/topics/overview/00-index.md](docs/topics/overview/00-index.md)，开发入口见 [AGENTS.md](AGENTS.md)。

学习日志（本地 `localStorage`，页脚可导出 `.txt` 交给大模型复盘）的字段与复盘 SOP 见 [docs/topics/learning-path/learning-log-protocol.md](docs/topics/learning-path/learning-log-protocol.md)。

## 本地开发与构建

```bash
bun install
bun run dev      # 开发预览
bun run build    # 生成纯静态产物到 apps/web/out/
bun run check    # 测试 + 生产构建
```

构建产物位于 `apps/web/out/`，为纯静态站点，可直接托管到任意静态文件服务器或对象存储。

## 许可证

本项目采用 [MIT License](LICENSE) 开源。

## 维护者

- GitHub：[shukang11](https://github.com/shukang11)
- 源码仓库：[hexagrams-learning-web](https://github.com/shukang11/hexagrams-learning-web)
