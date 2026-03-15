# packages/core AGENTS.md

## 模块定位

**核心六爻逻辑库**，纯 TypeScript 实现，无 UI 依赖。

- 是整个项目的基础
- 所有其他模块（data、web、cli）的底层依赖

## 职责范围

| 职责 | 说明 |
|------|------|
| 卦象计算 | 起卦、变卦、爻值转换算法 |
| 类型定义 | 六爻核心类型（LineValue, LinePos 等） |
| 分享编码 | URL 参数编码/解码 |
| AI 模板 | 生成可复制给大模型的提示模板 |

## 不负责的领域

- ❌ UI/界面渲染
- ❌ 数据存储（localStorage/IndexedDB/Cloudflare D1）
- ❌ 网络请求
- ❌ 用户交互流程

## 核心类型

```typescript
// 爻值：6=老阴, 7=少阳, 8=少阴, 9=老阳
type LineValue = 6 | 7 | 8 | 9;

// 爻位：1=初爻, 2=二爻, 3=三爻, 4=四爻, 5=五爻, 6=上爻
type LinePos = 1 | 2 | 3 | 4 | 5 | 6;
```

## 代码规范

### 1. 函数式风格

优先使用纯函数，保持输入输出可预测：

```typescript
// ✅ 推荐：纯函数
export function linesToHexagramId(lines: LineValue[]): number {
  return bitsToId(linesToBits(lines));
}
```

### 2. 错误处理

- 使用明确的异常消息
- 边界验证在函数入口处进行

```typescript
// ✅ 推荐：明确的错误消息
if (lines.length !== 6) {
  throw new Error("六爻必须恰好 6 条");
}

// ✅ 推荐：返回 null 表示未找到
export function getHexagramBySlug(slug: string): HexagramDetail | null {
  return HEXAGRAMS.find((item) => item.slug === slug) ?? null;
}
```

### 3. 类型导出

所有公开 API 的类型必须从 `index.ts` 统一导出：

```typescript
// index.ts
export * from "./types";
export * from "./hexagram";
export * from "./casting";
export * from "./share";
export * from "./template";
```

## 测试要求

### 1. 测试文件位置

测试文件与源文件放在**同一目录**：

```
packages/core/src/
├── casting.ts
├── casting.test.ts    # ✅ 同一目录
├── hexagram.ts
├── hexagram.test.ts   # ✅ 同一目录
└── ...
```

### 2. 覆盖率要求

核心算法（[`hexagram.ts`](packages/core/src/hexagram.ts)、[`casting.ts`](packages/core/src/casting.ts)）必须达到 **100% 分支覆盖**。

### 3. 边界测试用例

| 函数 | 必须覆盖的边界 |
|------|---------------|
| `linesToHexagramId` | 6 条爻、边界值 6/7/8/9 |
| `idToBits` | id=1, id=64 |
| `changingLinesFromValues` | 无动爻、全部动爻 |
| `decodeShare` | 非法参数、边界值 |

## 依赖原则

- **禁止**引入外部运行时依赖（仅允许类型定义）
- 所有功能必须使用纯 TypeScript 实现

## 公开 API 稳定性

此模块为其他模块提供基础能力，公开 API 必须保持向后兼容：

1. 导出函数签名不可随意更改
2. 新增导出必须向后兼容
3. 废弃 API 必须标记 `@deprecated` 并保留至少一个版本
