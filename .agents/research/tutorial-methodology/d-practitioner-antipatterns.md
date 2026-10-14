# 教程写作一线经验与反模式清单

## 1. 核心来源与具体主张

### DigitalOcean Technical Writing Guidelines
- **核心主张**：教程本质是**程序性任务（Procedural Task）**。每个教程必须由具体的「可检验前置条件（Prerequisites）」、「分步动作（Steps: 做什么 + 为什么做）」和「结论」构成。代码与命令必须独立成块，且前置有目的说明、后置有参数与行为解释。（DigitalOcean 2023, https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines）
- **独有判断**：**「前置条件必须是可执行检查单，禁止模糊的经验描述」**。严禁写「读者需熟悉 JavaScript」，必须精确到「已配置非 root sudo 用户并启用防火墙的 Ubuntu 22.04 服务器」并附带可验证前置教程链接；所有步骤必须由技术编辑从全新环境（vanilla environment）端到端复现验证。（DigitalOcean 2023, https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines）

### Tom Johnson (I'd Rather Be Writing / learnapidoc)
- **核心主张**：教程（Getting Started / Tutorials）与参考文档（Reference）服务于截然不同的认知模式：前者是「行动导向（reading-to-do）」，后者是「信息检索导向（reading-to-find）」。教程的职责是给读者建立即时的掌控感和端到端成功体验（Success Path），而非穷举功能。（Tom Johnson 2021, https://idratherbewriting.com/blog/balancing-product-overviews-with-getting-started-tutorials/）
- **独有判断**：**「参考文档像食材库，教程像菜谱；最危险的失败是教程试图兼职食材库」**。很多入门教程失败正是因为在操作路径中塞入过多的概念分支与参数穷举，导致读者在获得第一个成功运行（First Mile）之前就因认知过载而流失。（Tom Johnson 2021, https://idratherbewriting.com/blog/balancing-product-overviews-with-getting-started-tutorials/）

### Julian Shapiro (Writing Well Handbook)
- **核心主张**：技术与非虚构写作的核心公式是 `质量 = 新颖度 (Novelty) × 共鸣度 (Resonance)`。教程不能是干燥的说明书，必须通过节奏控制与认知多巴胺（Dopamine Counting）持续消解读者的阅读阻力（Friction），使读者产生认知推进感。（Julian Shapiro 2021, https://www.julian.com/guide/write/rewriting）
- **独有判断**：**「在开篇买断读者的信任（Goodwill），并刻意延迟次要信息暴露」**。读者中途流失主因是怀疑感（Skepticism，如觉得无用、太繁琐或不可行）。导言必须在前三句话明确价值承诺，在关键节点设计认知高潮（Peak of insight），次要复杂性坚决后置或剪除。（Julian Shapiro 2021, https://www.julian.com/guide/write/ideas）

### 阮一峰 (《科技爱好者周刊》与中文技术写作规范)
- **核心主张**：技术写作的首要原则是**单线结构（线性结构）**。人类思维是网状发散的，但有效传达必须梳理成一条不分叉的观光主线；一篇文章只讲透一件事，由浅入深、层层递进。（阮一峰 2024, https://www.ruanyifeng.com/blog/2024/01/weekly-issue-288.html）
- **独有判断**：**「技术写作无关文学文采，本质是思维整理与消除语法噪音」**。强推极短句（单句尽量 ≤20 字，绝对禁止 >40 字）、杜绝双重否定、中英文混排严格规范，甚至坦承以“初学者自学笔记”视角下笔，反而比专家居高临下的布道更容易击中读者痛点。（阮一峰 2016, https://www.ruanyifeng.com/blog/2016/10/document_style_guide.html；阮一峰 2023, https://developer.aliyun.com/article/826652）

### 廖雪峰 (廖雪峰的官方网站 / 编程入门教程)
- **核心主张**：初学者教程的核心驱动力是**即时可运行与高密度报错防御**。教程必须从最轻量的交互环境起步（如 REPL 解释器），每段代码均附带预期运行输出。（廖雪峰 2020, https://liaoxuefeng.com/books/python/first-program/）
- **独有判断**：**「预判并展示新手的真实语法翻车现场」**。不只给正确代码，而是主动展示初学者最常犯的低级错误（如中文全角引号、缩进空格混用、缺少 return），并给出对应的解释器报错截屏与修复对照，消除初学者面对报错时的恐惧心理。（廖雪峰 2020, https://liaoxuefeng.com/books/python/first-program/）

## 2. 教程常见反模式总表

| 反模式 | 为什么有害 | 来源 |
| :--- | :--- | :--- |
| **模糊前置依赖** (Vague Prerequisites) | 读者按步骤操作到中途报错崩溃，无法分辨是环境缺失还是教程错误，产生严重挫败感 | DigitalOcean 2023, https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines |
| **概念/参数穷举** (Encyclopedia Creep) | 打断动手的行进动量（Momentum），把教程写成字典，导致读者认知过载而中途弃读 | Tom Johnson 2021, https://idratherbewriting.com/blog/balancing-product-overviews-with-getting-started-tutorials/ |
| **孤立代码无解释** (Orphan Code Blocks) | 读者只能机械盲目复制粘贴（Cargo Cult），一旦遇到细微场景差异就完全无法迁移应用 | DigitalOcean 2023, https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines |
| **网状思维分叉** (Branching Mind Trap) | 频繁插入“另外这里也可以如何”、“如果用某技术还可以这样”，使线性学习路径变成迷宫 | 阮一峰 2024, https://www.ruanyifeng.com/blog/2024/01/weekly-issue-288.html |
| **完美主义假设** (Happy Path Delusion) | 仅演示一切正常时的理想输出，完全忽略常见新手配置错误与报错排查，让读者在第一次报错时卡死 | 廖雪峰 2020, https://liaoxuefeng.com/books/python/first-program/ |
| **缺失价值前置** (Deferred Why / Weak Hook) | 一上来就罗列冗长配置步骤，未向读者证明“为什么值得学”与“学完能做出什么”，耗尽读者耐受度 | Julian Shapiro 2021, https://www.julian.com/guide/write/ideas |
| **长难句与语法噪音** (Syntactic Noise) | 超过40字长句、被动语态及多重修饰，迫使读者把认知带宽消耗在语法解析而非技术逻辑上 | 阮一峰 2016, https://www.ruanyifeng.com/blog/2016/10/document_style_guide.html |
| **教程与参考混同** (Genre Confusion) | 让初学者在快速走通流程时被迫查阅完整的 API 字典规范，阻碍端到端闭环达成 | Tom Johnson 2021, https://idratherbewriting.com/blog/balancing-product-overviews-with-getting-started-tutorials/ |

## 3. 教学型教程 vs API 参考文档的本质差异

| 比较维度 | 教学型教程 (Tutorials / Getting Started) | API 参考文档 (Reference Documentation) |
| :--- | :--- | :--- |
| **核心读者心态** | 「Reading-to-do / Reading-to-learn」：焦虑、追求快速走通端到端闭环、建立信心 | 「Reading-to-find」：目标精确、只想查特定参数类型/返回值/边界条件、求快求准 |
| **组织结构** | **线性时间轴**（Step 1 → Step 2 → 达成最终目标），单向推进，严格控制分叉 | **树状/网状字典轴**（Endpoint/Class/Method 字母或功能分类），任意入口随机访问 |
| **内容完整度策略** | **故意省略次要参数**，只给最小可行配置（Minimal Viable Configuration） | **极度追求完备穷举**，必须覆盖所有参数、类型、默认值、异常错误码 |
| **解释重心** | **为什么这么做（Why & Context）** + 动作意图 + 常见坑点解释 | **精准是什么（What & Spec）** + 形式定义 + 精确字段边界与约束 |
| **成功标准** | 读者是否在零卡顿下完成了一个具体的可运行产物，获得成就感 | 读者是否能在 10 秒内找到所需字段并无歧义地搞清楚调用契约 |
| **典型代表比喻** | **菜谱（Recipe）**：指导新手按固定次序下料翻炒出第一盘菜 | **食材原料表（Pantry/Dictionary）**：供熟手厨师查阅成分含量与保质期 |

## 4. 共识结论 vs 个人偏好

### 多位作者独立得出的一致结论（高置信度共识）
1. **教程必须单线推进，强行切断发散分支**：DigitalOcean（分步 Step 严控）、阮一峰（单线结构）、Tom Johnson（最小行动路径）一致认为，教程绝不能中途展开多个架构分支，必须保证单一主线。（DigitalOcean 2023, https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines；阮一峰 2024, https://www.ruanyifeng.com/blog/2024/01/weekly-issue-288.html）
2. **环境前置条件必须严格精确且可复现**：DigitalOcean 与国内外工程作者一致主张前置环境必须是检查单（Checklist），严禁使用“读者需熟悉某领域”等虚泛表述。（DigitalOcean 2023, https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines）
3. **解释紧贴操作：每一段代码都要说明“为什么”**：代码块前后必须分别交代“动作意图”与“关键参数含义”，孤立贴代码是公认的恶习。（DigitalOcean 2023, https://www.digitalocean.com/community/tutorials/digitalocean-s-technical-writing-guidelines；Tom Johnson 2021, https://idratherbewriting.com/blog/balancing-product-overviews-with-getting-started-tutorials/）
4. **教程与参考必须严格分流**：Tom Johnson 与各主流技术文档体系公认，将 API 字典塞进新手教程会同时激怒新手（看不懂）与专家（找不到）。（Tom Johnson 2021, https://idratherbewriting.com/blog/balancing-product-overviews-with-getting-started-tutorials/）

### 仅属个别作者的特定偏好（情境性主张）
1. **多巴胺计数与延迟满足（Julian Shapiro）**：将叙事悬念与峰值多巴胺设计引入技术教程，适合高流量个人深度博客与思想型长文，但严肃工程团队（如 DigitalOcean / 云厂商文档）通常更偏好朴素平铺直叙，避免戏剧化悬念。（Julian Shapiro 2021, https://www.julian.com/guide/write/rewriting）
2. **故意展示初学者报错现场（廖雪峰）**：在基础语言教程中主动写错代码展示 SyntaxError 极具教学价值，但在企业级产品教程或云部署指南中，通常只在文末提供 Troubleshooting 章节，而非在正文中故意诱发报错。（廖雪峰 2020, https://liaoxuefeng.com/books/python/first-program/）
3. **绝对字数上限与初学者笔记人设（阮一峰）**：严格限制每句不超过 20 字，以及公开声明“以初学者自学笔记视角写教程”，体现其个人平民化布道特色；企业官方指南通常要求第三人称或客观第二人称，不宜过度个人化。（阮一峰 2016, https://www.ruanyifeng.com/blog/2016/10/document_style_guide.html；阮一峰 2023, https://developer.aliyun.com/article/826652）
