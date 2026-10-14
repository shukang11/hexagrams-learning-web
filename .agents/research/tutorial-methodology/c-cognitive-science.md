# 支撑教程设计的认知科学证据

## 1. 认知负荷理论（Cognitive Load Theory, CLT）

认知负荷理论立足于人类认知架构：长时记忆容量无限并存储图式（schemas），而工作记忆在处理新信息时容量极度有限（Sweller, 1988）。理论区分了三种负荷：

- **内在认知负荷（Intrinsic Cognitive Load）**：由学习材料本身的内在复杂度及其“元素交互度”（element interactivity）决定，同时取决于学习者已有的先验图式水平。元素交互度高时，多个元素必须在工作记忆中同时并发处理（Sweller, 2010）。
- **外在认知负荷（Extraneous Cognitive Load）**：由教学呈现方式或任务设计不当引起的无效心理负荷。它强加了与图式构建无关的认知加工（如在分离图文中来回搜寻关联），直接挤占有限的工作记忆资源（Sweller et al., 1998）。
- **紧密相关认知负荷 / 有效负荷（Germane Cognitive Load）**：
  - *早期定义（1998）*：指直接促进图式构建与自动化的高质量认知努力，与外在负荷呈此消彼长的互补关系（Sweller et al., 1998）。
  - *重构演变（2010/2019）*：Sweller 在 2010 年及后续修正中明确指出，有效负荷并非独立于前两者叠加的第三种负荷实体，而实质上是“将工作记忆资源从外在无效加工重新分配并重定向到处理内在复杂度的过程”（Sweller, 2010; Sweller et al., 2019）。

**出处：**
- Sweller, J. (1988). Cognitive Load During Problem Solving: Effects on Learning. *Cognitive Science*, 12(2), 257–285. (https://doi.org/10.1207/s15516709cog1202_4)
- Sweller, J., van Merriënboer, J. J. G., & Paas, F. (1998). Cognitive Architecture and Instructional Design. *Educational Psychology Review*, 10(3), 251–296. (https://doi.org/10.1023/A:1022193728205)
- Sweller, J. (2010). Element Interactivity and Intrinsic, Extraneous, and Germane Cognitive Load. *Educational Psychology Review*, 22(2), 123–138. (https://doi.org/10.1007/s10648-010-9128-5)
- Sweller, J., van Merriënboer, J. J. G., & Paas, F. (2019). Cognitive Architecture and Instructional Design: 20 Years Later. *Educational Psychology Review*, 31(2), 261–292. (https://doi.org/10.1007/s10648-019-09465-5)

---

## 2. 样例效应（Worked Example Effect）

### 原始实验与证明结论
- **原始出处**：Sweller & Cooper (1985) 在《Cognition and Instruction》发表的代数学习实验；Sweller (1988) 在《Cognitive Science》完成理论奠基。
- **实验证明**：
  - Sweller & Cooper (1985) 通过 5 组对照实验对比“研读完整样例”与“传统解题练习”。结果表明，学习样例组在初始学习阶段所耗时间显著减少，在随后的同构测试中解题速度大幅提升且数学错误率显著下降。
  - Sweller (1988) 揭示了底层机制：传统解题迫使新手使用“目标手段分析”（means-ends analysis），该搜索策略高度消耗工作记忆资源，导致无力抽取结构规律；而结构化样例直接将注意力聚焦于“问题状态-转换算子”的对应关系，使工作记忆得以全力用于图式提炼。
- **关键原著短引文**：
  > "Studying a worked example does not require extensive use of search techniques but does provide the information required for schema acquisition. Attention is shifted from the goal of a problem to relations between relevant problem states and relevant moves." (Sweller & Cooper, 1985, p. 60)

### 样例效应失效/不成立的边界条件
1. **元素交互度过低**：当知识点彼此独立、复杂度低时，样例无显著优势，甚至被自主生成练习（Generation Effect）反超（Chen et al., 2015）。
2. **学习者具备先验经验**：当学习者已有相关图式时，完整样例退化为冗余信息，引发专家逆转效应（Kalyuga et al., 2003）。
3. **分心/注意力分离设计（Split-attention）**：若样例步骤与说明文字物理分离或缺乏统整，外在负荷过高会抵消样例红利（Tarmizi & Sweller, 1988）。
4. **被动浅层浏览**：若缺乏自我解释提示（Self-explanation prompt）或主动加工，学习者容易产生“看懂了的错觉”而无法建立深层图式（Renkl, 2002; Chi et al., 1989）。
5. **远迁移任务限制**：纯同构样例仅对近迁移任务高度有效；对于非良构或高异构问题，单一固定样例无法有效支持策略迁移。

**出处：**
- Sweller, J., & Cooper, G. A. (1985). The Use of Worked Examples as a Substitute for Problem Solving in Learning Algebra. *Cognition and Instruction*, 2(1), 59–89. (https://doi.org/10.1207/s1532690xci0201_3)
- Chen, O., Kalyuga, S., & Sweller, J. (2015). The worked example effect, the generation effect, and element interactivity. *Journal of Educational Psychology*, 107(3), 689–704. (https://doi.org/10.1037/edu0000018)

---

## 3. 专家逆转效应（Expertise Reversal Effect）

### 原始出处与核心结论
- **原始出处**：Kalyuga, Ayres, Chandler, & Sweller (2003) 综述论文；实证早见于 Kalyuga, Chandler, & Sweller (1998)。
- **核心结论**：对新手极其高效的教学支架（如详尽分步样例、图文伴随指导），随着学习者专业度提升，其积极效应会逐步弱化、消失，甚至逆转为负面阻碍（老手在低指导或无指导自主解决下的表现反优于提供详尽指导）。
- **关键原著短引文**：
  > "Instructional techniques that are highly effective with inexperienced learners can lose their effectiveness and even have negative consequences when used with more experienced learners... Unless experienced learners can avoid processing redundant units of information, they must integrate and cross-reference this redundant information with their available knowledge schemas." (Kalyuga et al., 2003, pp. 23, 29)

### 矛盾解释：“新手嫌不够细、老手嫌太啰嗦”
- **认知科学机制**：
  - **新手视角（图式缺失）**：长时记忆中缺少图式，面对复杂概念或多步流程时，各步骤是高度分散的离散元素。没有外部穷尽细化的分步指导，工作记忆即刻过载并陷入迷茫，表现为“嫌不够细”。
  - **老手视角（图式充裕与冗余冲突）**：长时记忆中已固化高阶图式，可将整串步骤视为单一信息块提取。当教程强加细节逐步解释时，老手无法完全忽略外界刺激，被迫在“外部输入信息”与“内部成熟图式”之间进行不必要的交叉比对（cross-referencing），引发强烈的冗余认知负荷，表现为“嫌太啰嗦”且操作速度被拖慢。

### 实践中的公认解法
1. **样例渐隐法（Faded Worked Examples）**：从完整样例（Full example）逐步过渡到部分填空步骤（Completion problem），最后完全转入独立解题（Independent problem solving），随能力提升剥离支架（Renkl & Atkinson, 2003）。
2. **渐进式披露（Progressive Disclosure）与分层设计**：首屏仅展示主干流程与关键结论，将展开的推导过程、参数细项置于折叠抽屉（Collapsible/Details）或按需弹窗中，新手按需下钻，老手免受视觉噪声干扰。
3. **摘要前置 / 关键路径快览（Executive Summary / TL;DR）**：提供直达核心产出物的快速路径与自测检查单，允许熟练者直接跳跃，初学者按部就班。
4. **自适应/用户分支（Adaptive / Learner-Paced Routing）**：提供前置水平自选或诊断测试，根据能力等级动态呈现对应粒度的指导文档。

**出处：**
- Kalyuga, S., Ayres, P., Chandler, P., & Sweller, J. (2003). The Expertise Reversal Effect. *Educational Psychologist*, 38(1), 23–31. (https://doi.org/10.1207/S15326985EP3801_4)
- Kalyuga, S., Chandler, P., & Sweller, J. (1998). Levels of Expertise and Instructional Design. *Human Factors*, 40(1), 1–17. (https://doi.org/10.1518/001872098779480587)
- Renkl, A., & Atkinson, R. K. (2003). Structuring the transition from example study to problem solving in cognitive skill acquisition: A cognitive load perspective. *Educational Psychologist*, 38(1), 15–22. (https://doi.org/10.1207/S15326985EP3801_3)

---

## 4. Mayer 多媒体学习原则（Multimedia Learning Principles）

选自多媒体学习认知理论（CTML），按教程设计最强相关性精选 5 项原则：

1. **连贯原则（Coherence Principle）**
   - *定义*：当排除与主题无直接因果关联的冗余文字、背景音乐、趣味插图或题外话时，学习者理解更深（Weeding out extraneous material）。
   - *出处*：Mayer (2021), *Multimedia Learning* (3rd ed.), Ch. 6; Fiorella & Mayer (2021), *The Cambridge Handbook of Multimedia Learning* (2nd/3rd ed.), Ch. 14. (https://doi.org/10.1017/9781108894333.014)
2. **提示/信号原则（Signaling / Cueing Principle）**
   - *定义*：当添加突显核心信息组织结构的视觉线索（如重点高亮、层级编号、引导箭头、流程导图）时，学习迁移效果更好。
   - *出处*：van Gog (2021), *The Cambridge Handbook of Multimedia Learning*, Ch. 17; Mayer (2021), *Multimedia Learning*, Ch. 7. (https://doi.org/10.1017/9781108894333.017)
3. **空间邻近原则（Spatial Contiguity Principle）**
   - *定义*：将对应的文字说明与图表/界面控件在页面空间上紧邻呈现，而非分离在文末、附录或不同滚屏区域，以消除视线来回搜寻的注意力分散。
   - *出处*：Mayer & Fiorella (2021), *The Cambridge Handbook of Multimedia Learning*, Ch. 14; Mayer (2021), *Multimedia Learning*, Ch. 9. (https://doi.org/10.1017/9781108894333.014)
4. **冗余原则（Redundancy Principle）**
   - *定义*：当画面已有清晰图示与简要标注时，避免同时叠加逐字照读的长文本说明；当单一模态已足以解释清楚时，过度堆叠同义解释会造成认知拥堵。
   - *出处*：Kalyuga & Sweller (2021), *The Cambridge Handbook of Multimedia Learning*, Ch. 16; Mayer (2021), *Multimedia Learning*, Ch. 8. (https://doi.org/10.1017/9781108894333.016)
5. **分块原则（Segmenting Principle）**
   - *定义*：将长篇连续的多步骤教程拆分为由学习者自主控制推进节奏的离散单元（User-paced segments），其效果显著优于连续灌输。
   - *出处*：Mayer & Fiorella (2021), *The Cambridge Handbook of Multimedia Learning*, Ch. 19; Mayer (2021), *Multimedia Learning*, Ch. 12. (https://doi.org/10.1017/9781108894333.019)

**专著总出处：**
- Mayer, R. E. (2021). *Multimedia Learning* (3rd ed.). Cambridge University Press. (https://doi.org/10.1017/9781316941355)
- Mayer, R. E. (Ed.). (2021). *The Cambridge Handbook of Multimedia Learning* (2nd/3rd ed.). Cambridge University Press. (https://doi.org/10.1017/9781108894333)

---

## 5. 证据层级：稳健结论 vs 争议与边界条件

### A. 经过大量稳健重复验证的结论（Robust & Highly Replicated）
- **新手阶段的样例效应（Worked Example Effect）**：在良构领域（数学、编程、逻辑操作等高元素交互任务），大量元分析与跨学科独立实验均证明分步样例显著优于新手独立探索与题海练习（Sweller et al., 2011）。
- **空间邻近效应（Spatial Contiguity / Split-Attention Elimination）**：中位效应量 $d \ge 1.0$；消除图文空间分离带来的视线往返搜寻，能稳定降低外在负荷并提升理解深度（Mayer & Fiorella, 2021）。
- **连贯原则（Coherence Principle）**：大量重复实验证实，删减与学习目标无关的“趣味点缀”和背景噪音能稳定提升深层迁移表现（中位效应量 $d \approx 0.86$）。
- **专家逆转效应（Expertise Reversal Effect）**：在航空、电气、医学、编程等多领域中普遍被验证，证实指导设计的有效性必然与受众先验知识强互动。

### B. 存在显著争议或边界条件苛刻的结论（Controversial / Heavily Qualified）
- **有效负荷（Germane Load）的独立存在性争议**：早期理论将其作为与外在负荷并列的实体测量，但后续发现问卷测量（如 DeLeeuw & Mayer, 2008）难以在心理测量学上将其与内在负荷清晰分离；Sweller 团队最终在 2010/2019 年撤销其独立第三负荷地位，降级为工作记忆的分配功能（Sweller, 2010）。教程设计中不宜宣称“增加有效负荷”，而应表述为“引导注意力到内在图式加工”。
- **通道/模态原则（Modality Principle）在纯网页与复杂文本中的失效**：实验室中“口述音频+静态画面”常优于“文字+静态画面”，但在包含长篇代码、数学符号、生僻术语或非母语阅读的 Web 教程场景下，口述音频会产生“瞬态信息效应”（Transient Information Effect，听完即逝无法定格复查），此时静态书面文字更利于用户自控步调与回溯（Jiang & Sweller, 2021）。
- **非良构领域与发散思维任务的边界**：在开放式推演、哲学思辨、非固定因果系统的场景中，固定步骤的 Worked Example 往往容易诱发刻板定势，难以自动外推到非预设情境，必须配合变式（Task variability）与错误辨析。
- **伪科学警惕：学习风格（Learning Styles）**：所谓“视觉型/听觉型学习者”假说已在现代认知科学界被彻底证伪为“神经神话”（Neuromyth），设计教程时不应依据所谓学习风格做内容分流，而必须依据**先验知识水平（新手/专家）**与**任务信息结构**进行分层（Kirschner & van Merriënboer, 2013）。

**出处：**
- Sweller, J., Ayres, P., & Kalyuga, S. (2011). *Cognitive Load Theory*. Springer. (https://doi.org/10.1007/978-1-4419-8126-4)
- Jiang, D., & Sweller, J. (2021). The Transient Information Principle in Multimedia Learning. In *The Cambridge Handbook of Multimedia Learning* (pp. 268–276). (https://doi.org/10.1017/9781108894333.021)
- Kirschner, P. A., & van Merriënboer, J. J. G. (2013). Do Learners Really Know Best? Urban Legends in Education. *Educational Psychologist*, 48(3), 169–183. (https://doi.org/10.1080/00461520.2013.804395)
