# Topics 索引

**产品规格的唯一真源**在 `docs/topics/<kebab-case>/`。本页说明边界与字段含义；总图 [§4 新行为挂哪](../architecture.md#4-新行为挂哪) 只链到正式 topic。

## 边界

- 一个 topic = 一个可复述的产品问题域
- 跨 topic 只链接，不复述
- 禁止在 `docs/` 根再开「某 topic 的补充篇」

## Topic 入口 `00-index.md` 各节写什么

| 节 | 职责 |
|----|------|
| **范围** | 解决什么问题、不解决什么 |
| **行为契约** | 正常路径的输入、输出、状态 |
| **失败与边界** | 错误、空值、权限、并发等 |
| **相关链接** | 其他 topic / 原型；只链不复述 |

同一 topic 下可有多篇文档：入口固定为 `00-index.md`；补充规格用 `01-…md`、`02-…md` 等。用数字前缀控制阅读顺序（`00`、`01` …）。

## 正式 Topics

| Topic | 职责 | 入口 |
|------|------|------|
| [产品总览](./overview/) | 出发点、北极星目标、路线图、用户故事、边界 | `overview/` |
| [学习路径与知识库](./learning-path/) | 知识库与路线引导两层、路由、左树与封面布局、站点打通 | `learning-path/` |
| [知识关系数据模型](./knowledge-model/) | 簇、依赖、速查、内容规范、数据管线 | `knowledge-model/` |

> `_example/` 是隐藏骨架，不是正式规格。

## 新建 topic

1. **复制** `docs/topics/_example/` 为 `docs/topics/<kebab-case>/`（`_example` 是隐藏骨架，不是正式规格）
2. 改 `00-index.md` 标题与各节正文
3. 在 `architecture.md` §4 增加一行并链到本 topic
