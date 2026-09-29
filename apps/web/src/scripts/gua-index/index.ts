/**
 * /gua 页客户端控制器 —— 由 pages/gua/index.astro 的 <script is:inline> 块抽离而来
 * （原第 291–492 行）。
 *
 * 职责：四类视图 Tab 切换（文王序 / 京房八宫 / 经纬方阵 / 全卦一览）、
 * 「进阶象数」开关、各视图的二级筛选、卦序歌聚焦伴读，以及全局即时搜索的显隐与空态。
 * 搜索卡片已在服务端全量预渲染，此处只按 data-search-text 做显隐，不再做过滤计算。
 *
 * ⚠️ 与既有两个脚本（scripts/start、scripts/result）保持一致的两点：
 *   1. 去掉 `is:inline`：本模块由页面 `<script>` 以打包模块方式加载；
 *   2. 用 `readyState` 守卫替代裸 `DOMContentLoaded` 监听。
 *      原写法把全部逻辑包在 `document.addEventListener("DOMContentLoaded", …)` 里，
 *      在 `is:inline`（按书写位置立即执行）下成立；改打包模块后脚本具有 defer 语义，
 *      虽按规范仍在 DOMContentLoaded 之前求值、监听器仍会触发，但那是**依赖规范时序**的
 *      脆弱假设。readyState 守卫两种情形都覆盖，消除该假设。
 *      绑定时机等价：模块本身已 defer（DOM 就绪），故直接执行与在 DOMContentLoaded 回调里执行等价。
 *
 * ⚠️ 3. 必须挂 `astro:page-load` 兜底（View Transitions 下的重绑时机）。
 *      全站启用了 <ClientRouter />（见 components/Layout.astro）。从站内其它页面
 *      点链接进 /gua 时，Astro 只替换 <body> 并派发 astro:page-load，
 *      **不会重新执行本 ES 模块**（模块只求值一次）。
 *      若只依赖模块顶层的 readyState 分支，跨页导航进入 /gua 后所有监听器都不存在，
 *      Tab / 筛选 / 搜索 / 卦序歌高亮会**全部静默失效**（页面不报错，最难查）。
 *      仓库其余交互脚本（Layout.astro / GuaxugeBanner.astro / WikiToc.astro /
 *      gua-detail-client.ts / YaoSandboxView.astro）均已挂此兜底，本脚本此前是唯一漏网的。
 *      幂等：用 dataset 标记守住，避免「首次加载已调用 + page-load 再调」造成重复绑定
 *      ——那会让点一次诗句触发两遍，第二次命中「已 active → clearSongFocus」分支，
 *      表现为「点了没反应」，与不绑定几乎无法区分。
 *
 * 回归守护：lib/gua-index-contract.test.ts 断言页面显式调用 initGuaIndexPage()、
 * 产物 HTML 的可执行 JS 中含本页交互标志串（防脚本被静默丢弃或退回 is:inline），
 * 以及本模块必须挂 astro:page-load 且带幂等守卫。
 */

export function initGuaIndexPage(): void {
  // 幂等守卫：容器上打标记，重复调用直接返回（见文件头 ⚠️ 3）。
  const root = document.getElementById("pairs-grid-container");
  if (!root || root.dataset.guaIndexBound === "1") return;
  root.dataset.guaIndexBound = "1";

  let currentLens = "wenwang";
  // 「当前聚焦哪几句卦序歌」的状态真源是 DOM：.song-chunk.active + .pair-card-box.song-focused
  // + .has-focus-song（由 clearSongFocus() 统一清除）。2026-09-29 裁决（见下），不再另存副本。
  //
  // 背景：此处原有一个 `let activeSongPairs = null`，写入 2 处（点击诗句、clearSongFocus）、
  // 读取 0 处。它曾被连续推迟三次（gua-index-split → unused-asset-cleanup → followups-style-contract
  // 的 B4），因为「删掉一个状态变量」看起来是在裁决状态真源而非删无用语句。
  // 本次裁决依据（均已核实）：
  //   1. 全仓库无任何 reflective 读路径（无 window[...] / eval / 序列化）；
  //   2. docs/ 与 docs/topics/ 无任何「切 Tab 或搜索时保留伴读聚焦」的规格要求；
  //   3. 构建产物里该赋值**已被 minifier 整段消除**（压缩后直接从 classList.add 到 songIndicator 赋值，
  //      中间无任何变量写入）—— 打包器已独立证明它无读者。
  // 因此删除它行为变化为零。将来若要把「跨视图恢复聚焦」做成真需求，
  // 应走 followups B4 的方案 B：新增 setSongFocus(pairs | null) 单一入口并让状态成为真源，
  // 而不是恢复一个没人读的裸变量。

  const tabBtns = document.querySelectorAll(".lens-tab-btn");
  const subPanes = document.querySelectorAll(".sub-controls-pane");
  const viewSections = document.querySelectorAll(".lens-view-section");
  const advCheckbox = document.getElementById("advanced-toggle-checkbox");
  const searchInput = document.getElementById("gua-search-input");
  const searchResultsView = document.getElementById("view-search-results");
  const subControlsBar = document.querySelector(".lens-sub-controls-bar");
  const pairsContainer = root; // 上面已取，复用避免二次查询（两者指同一元素）
  // 注：`#guaxuge-banner` 的显隐由 GuaxugeBanner.astro 自行控制，本脚本不读取它。
  const songChunks = document.querySelectorAll(".song-chunk");
  const songIndicator = document.getElementById("song-active-indicator");

  // 1. 切换大类视图 Tab
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lens = btn.getAttribute("data-lens");
      if (!lens || lens === currentLens) return;
      currentLens = lens;

      tabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      subPanes.forEach((p) =>
        p.classList.toggle("active", p.id === `sub-controls-${lens}`)
      );
      viewSections.forEach((s) =>
        s.classList.toggle("active", s.id === `view-${lens}`)
      );

      // 重置搜索或执行搜索过滤
      applySearch();
    });
  });

  // 2. 进阶象数开关
  const advSwitchLabel = document.getElementById("advSwitchLabel");
  advCheckbox?.addEventListener("change", (e) => {
    const checked = e.target.checked;
    document.body.classList.toggle("show-advanced", checked);
    advSwitchLabel?.classList.toggle("checked", checked);
  });

  // 3. 文王序二级筛选
  const wenwangChips = document.querySelectorAll("[data-wenwang-filter]");
  wenwangChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      wenwangChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      const filter = chip.getAttribute("data-wenwang-filter");

      // 清空伴读高亮
      clearSongFocus();

      const pairBoxes = document.querySelectorAll(".pair-card-box");
      pairBoxes.forEach((box) => {
        const idx = parseInt(box.getAttribute("data-pair-idx") || "0", 10);
        const g1Id = parseInt(box.getAttribute("data-g1-id") || "0", 10);
        const g2Id = parseInt(box.getAttribute("data-g2-id") || "0", 10);

        let show = true;
        if (filter === "upper") show = idx <= 15;
        else if (filter === "lower") show = idx > 15;
        else if (filter === "xiaoxi") {
          const xiaoXiIds = [24, 19, 11, 34, 43, 1, 44, 33, 12, 20, 23, 2];
          show = xiaoXiIds.includes(g1Id) || xiaoXiIds.includes(g2Id);
        }
        box.style.display = show ? "" : "none";
      });
    });
  });

  // 4. 京房八宫二级筛选
  const palaceChips = document.querySelectorAll("[data-palace-filter]");
  palaceChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      palaceChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      const pCode = chip.getAttribute("data-palace-filter");

      const sections = document.querySelectorAll(".palace-block-section");
      sections.forEach((sec) => {
        const code = sec.getAttribute("data-palace-code");
        sec.style.display = pCode === "all" || code === pCode ? "" : "none";
      });
    });
  });

  // 5. 经纬方阵二级经卦高亮
  const matrixChips = document.querySelectorAll("[data-matrix-filter]");
  matrixChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      matrixChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      const tri = chip.getAttribute("data-matrix-filter");

      // 表格与列表共用同一套高亮逻辑：两者都在元素上带 data-upper / data-lower，
      // 小屏只切换显示形态，不另写分支（避免两份筛选真源）。
      const cells = document.querySelectorAll(".matrix-cell, .mm-item");
      cells.forEach((c) => {
        if (tri === "all") {
          c.classList.remove("focused-axis");
        } else {
          const up = c.getAttribute("data-upper");
          const low = c.getAttribute("data-lower");
          c.classList.toggle("focused-axis", up === tri || low === tri);
        }
      });
    });
  });

  // 6. 《卦序歌》单选聚焦伴读
  songChunks.forEach((chunk) => {
    chunk.addEventListener("click", () => {
      const pairsAttr = chunk.getAttribute("data-pairs");
      if (!pairsAttr) return;
      const targetPairs = pairsAttr.split(",").map(Number);

      // 如果已激活本句，再次点击则取消
      if (chunk.classList.contains("active")) {
        clearSongFocus();
        return;
      }

      songChunks.forEach((c) => c.classList.remove("active"));
      chunk.classList.add("active");

      if (songIndicator) {
        songIndicator.textContent = `聚焦伴读：${chunk.textContent} (第 ${targetPairs[0]} ~ ${targetPairs[targetPairs.length - 1]} 对)`;
      }

      pairsContainer?.classList.add("has-focus-song");
      const pairBoxes = document.querySelectorAll(".pair-card-box");
      pairBoxes.forEach((box) => {
        const pIdx = parseInt(box.getAttribute("data-pair-idx") || "0", 10);
        box.classList.toggle("song-focused", targetPairs.includes(pIdx));
      });

      // 平滑滚动到本组第一个卦对
      const firstTarget = document.getElementById(`pair-box-${targetPairs[0]}`);
      if (firstTarget) {
        firstTarget.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  function clearSongFocus() {
    songChunks.forEach((c) => c.classList.remove("active"));
    pairsContainer?.classList.remove("has-focus-song");
    document.querySelectorAll(".pair-card-box").forEach((b) => b.classList.remove("song-focused"));
    if (songIndicator) {
      songIndicator.textContent = "当前浏览：全景 32 对";
    }
  }

  // 7. 全局即时搜索：卡片已预渲染，此处只负责显隐与空状态
  function applySearch() {
    const raw = (searchInput?.value || "").trim();
    const q = raw.toLowerCase();
    const cards = searchResultsView
      ? Array.from(searchResultsView.querySelectorAll(".flat-search-card"))
      : [];
    const emptyState = document.getElementById("search-empty-state");
    const emptyQuery = document.getElementById("search-empty-query");

    // 无输入：恢复当前大类视图及子控制栏
    if (!q) {
      if (subControlsBar) subControlsBar.style.display = "";
      if (searchResultsView) searchResultsView.style.display = "none";
      viewSections.forEach((s) => {
        s.classList.toggle("active", s.id === `view-${currentLens}`);
      });
      if (emptyState) emptyState.hidden = true;

      // 还原文王视图的卡片筛选状态
      document.querySelectorAll(".pair-card-box").forEach((b) => {
        b.style.display = "";
      });
      return;
    }

    // 有输入：隐藏子控制条与常规三视图，切换到平铺直达网格
    if (subControlsBar) subControlsBar.style.display = "none";
    viewSections.forEach((s) => s.classList.remove("active"));
    if (searchResultsView) searchResultsView.style.display = "grid";

    let hits = 0;
    cards.forEach((card) => {
      const matched = (card.dataset.searchText || "").includes(q);
      card.style.display = matched ? "" : "none";
      if (matched) hits += 1;
    });

    if (emptyState) emptyState.hidden = hits > 0;
    if (emptyQuery) emptyQuery.textContent = raw;
  }

  searchInput?.addEventListener("input", applySearch);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGuaIndexPage);
} else {
  initGuaIndexPage();
}
// View Transitions：跨页导航进入 /gua 后模块不会重新求值，必须在此重绑（幂等，见文件头 ⚠️ 3）。
document.addEventListener("astro:page-load", initGuaIndexPage);
