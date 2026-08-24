---
nav:
  title: 数据模式
---

# 数据模式

## 范围

定义卦象基础数据（64 卦）的来源、处理与迁移契约。本 topic 解决：`packages/data` 当前如何组合数据、何时替换 sample-json 为全量解析。

不解决：用户行为数据（本地存储见[分享与隐私](../privacy-share/)）、云数据库接入（当前不做）。

## 行为契约

- **当前模式：`sample-json`**。`hexagrams.json` 提供 64 卦基础信息（id/slug/上下卦/keywords）；`hexagrams-sample.json` 提供样本详情（guaci/yaoci）。
- `data/index.ts` 合并两者：用样本详情**补全**基础数据，输出统一的 `HexagramDetail`，业务 API（`listHexagrams` / `getHexagramById` / `getHexagramBySlug`）恒定。
- `DATA_MODE` 常量标识当前模式，供诊断。

## 失败与边界

- 单卦同时存在于两份数据：以样本详情的 `keywords`/`guaci`/`yaoci` 覆盖为基础数据补全。
- 卦在样本缺失：退回基础数据，`guaci`/`yaoci` 可能缺省。
- 输入 id/slug 不存在：查询函数返回 `null`，调用方处理。
- `sample-json` 为临时模式，**替换不改业务 API**。

## 迁移计划

1. 新增 `gua` 目录解析器，输入 `gua/02_八卦详解/64卦/*.md`。
2. 输出对齐 `HexagramDetail` 类型。
3. 解析产物替换 `hexagrams-sample.json`，不改业务 API。
4. 增加字段校验与构建前检查，避免数据回归。

## 相关链接

- [产品与页面](../product/) — 页面如何消费数据
- [输出格式](../output-formats/) — 模板与 JSON 依赖的详情结构
- `packages/data/src/index.ts`
