# apps/cli AGENTS.md

## 模块定位

**命令行工具**，终端用户的快速起卦工具。

- 直接运行 TypeScript，无需构建步骤
- 依赖 `@hlw/core` 进行核心计算

## 职责范围

| 职责 | 说明 |
|------|------|
| CLI 参数解析 | --random, --lines, --share, --help, --version |
| 终端输出 | 起卦结果、分享链接的格式化输出 |
| 快速起卦 | 随机起卦、手动输入两种方式 |

## 不负责的领域

- ❌ UI/界面渲染
- ❌ 数据存储
- ❌ 网络请求

## 运行方式

```bash
# 直接运行（无构建步骤）
bun run src/index.ts
# 或
bun run --cwd apps/cli start
```

## CLI 参数

| 参数 | 说明 | 示例 |
|------|------|------|
| `--random` | 随机起卦（三枚硬币法） | `hexagram --random` |
| `--lines <values>` | 手动输入爻值（6个数字，逗号分隔） | `hexagram --lines 6,7,8,9,6,8` |
| `--share` | 生成分享链接参数 | `hexagram --random --share` |
| `--help` | 显示帮助信息 | `hexagram --help` |
| `--version` | 显示版本信息 | `hexagram --version` |

## 错误处理模式

- CLI 参数错误：输出错误信息到 stderr，进程退出码为 1
- 起卦逻辑错误：捕获异常，输出友好错误信息

```bash
# 参数错误示例
$ hexagram --random --lines 6,7,8,9,6,8
错误: --random 和 --lines 不能同时使用

# 缺少参数示例
$ hexagram
错误: 请指定起卦方式 (--random 或 --lines)
```

## 输出格式

### 正常输出

```json
📮 起卦结果:
{
  "primaryHexagramId": 1,
  "changingLines": [1, 3],
  "changedHexagramId": 2,
  "source": "random",
  "lines": [6, 7, 8, 9, 6, 8]
}

🔗 分享参数:
?h=1&m=1,3&src=random
```

### 帮助信息

```bash
🧘 易经起卦 CLI 工具 v0.1.0

用法:
  hexagram [选项]

选项:
  --random              随机起卦（三枚硬币法）
  --lines <values>     手动输入爻值（6个数字，用逗号分隔，如 6,7,8,9,6,8）
  --share              生成分享链接参数
  --help               显示帮助信息
  --version            显示版本信息

示例:
  hexagram --random                    # 随机起卦
  hexagram --lines 6,7,8,9,6,8        # 手动输入爻值起卦
  hexagram --lines 6,7,8,9,6,8 --share # 手动起卦并生成分享链接
```

## 依赖

- 依赖 `@hlw/core` 进行起卦计算和分享编码
- 使用 Node.js/Bun 内置的 `util.parseArgs` 解析参数

## 测试要求

- CLI 参数解析测试
- 输出格式验证
- 错误场景测试（参数冲突、非法输入）
