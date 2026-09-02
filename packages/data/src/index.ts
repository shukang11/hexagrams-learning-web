// 根入口：保持原有业务 API 不变（兼容现有 SSG/CLI/测试）。
// 完整 detail 数据仅经 detail 子入口（./detail）暴露，禁止客户端 bundle import；
// 浏览器侧请通过 /data/hexagrams/{id}.json 公开静态资产按需获取。
export * from "./detail";
export * from "./summary";

export const DATA_MODE = "generated-from-gua";
export const DATA_MODE_NOTE =
  "数据由 from-gua.ts 从 gua/ Markdown 生成；改 gua/ 后运行生成脚本，勿手动编辑 generated JSON。";