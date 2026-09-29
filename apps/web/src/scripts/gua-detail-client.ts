// @ts-nocheck
import { linePosName, type LinePos } from "@hlw/core";
export function initGuaDetailClient(config) {
  // 幂等守卫：本函数被页面在首屏与 astro:page-load 各调一次（View Transitions 兑底），
  // 而它内含 11 处 addEventListener。无守卫会重复绑定 —— 点一下 Tab / 沙盒 / 抽屉触发两遍，
  // 表现为“切换后又被切回”之类难查的双触发。以页面根容器 .gua-detail-page 的标记为界
  // （该容器在 /gua/[slug] 模板根上，换 body 后标记不存在，跨页导航进来能正常重跑）。
  const root = document.querySelector(".gua-detail-page");
  if (!root || root.dataset.guaDetailBound === "1") return;
  root.dataset.guaDetailBound = "1";

  const {
    lookupMapJson,
    initialBitsJson,
    teachingJson,
    currentId,
    currentSlug,
    currentName,
    currentSymbol
  } = config;

      const lookupMap = JSON.parse(lookupMapJson);
      const originalBits = JSON.parse(initialBitsJson); // 0 or 1, length 6
      let currentBits = [...originalBits];

      // ========== 1. Tab 切换逻辑 ==========
      const tabBtns = document.querySelectorAll(".tab-btn");
      const tabPanels = document.querySelectorAll(".tab-panel");
      const tabsWrapper = document.getElementById("detail-tabs-anchor");

      /**
       * 吸顶态切换：非吸顶时托盘完全透明（只用底线划界），吸顶后必须变成不透明实底，
       * 否则正文会从标签文字下方透出来互相叠字。
       * 用 IntersectionObserver 盯住托盘上方/下方各 1px 的哨兵，而非监听 scroll：
       * 滚动事件在移动端每一帧都触发，会让这层纯样式变化拖慢滚动。
       */
      if (tabsWrapper) {
        // 哨兵放在托盘之前（1px 高，不占位）：托盘未吸顶时哨兵可见，吸顶后哨兵被滚出上方。
        const sentinel = document.createElement("div");
        sentinel.setAttribute("aria-hidden", "true");
        sentinel.style.cssText = "height:1px;margin-bottom:-1px;pointer-events:none;";
        tabsWrapper.parentElement?.insertBefore(sentinel, tabsWrapper);

        // 吸顶线位置读 --sa-navbar-height 真源（随断点/字体由 JS 实测覆写），
        // 不写死数值——否则窄屏会误判吸顶时机。
        const readStickOffset = () => {
          const raw = getComputedStyle(document.documentElement)
            .getPropertyValue("--sa-navbar-height")
            .trim();
          const parsed = Number.parseFloat(raw);
          return Number.isFinite(parsed) ? parsed : 0;
        };

        let stuckObserver;
        let appliedOffset = null;
        const observeStuck = () => {
          // 吸顶线未变则不重建：resize 期间本函数每帧被调，
          // 而 rootMargin 在值不变时重建没有任何意义（IntersectionObserver 的
          // 首次回调是异步的，反复重建反而会把 is-stuck 再推迟一帧才归位）。
          const offset = readStickOffset();
          if (stuckObserver && offset === appliedOffset) return;
          appliedOffset = offset;

          stuckObserver?.disconnect();
          stuckObserver = new IntersectionObserver(
            ([entry]) => {
              tabsWrapper.classList.toggle("is-stuck", !entry.isIntersecting);
            },
            {
              // 上边界收到吸顶线位置：哨兵越过吸顶线即判定托盘已吸附。
              rootMargin: `-${offset}px 0px 0px 0px`,
              threshold: 0,
            },
          );
          stuckObserver.observe(sentinel);
        };
        observeStuck();
        /* 重建时机必须与 Layout.astro 写入 --sa-navbar-height 的时机对齐，
           否则 rootMargin 会停在旧值上（它创建后不可变）。
           Layout 在 5 个时机写这个变量：首屏 / fonts.ready / resize / load /
           astro:after-swap；此处只挂了 resize 就会漏掉字体就绪这一最常发生的高度漂移
           ——导航在窄屏下会因字体到位而从 71px 跳到 140px，而字体加载完成并不触发 resize。 */
        // 字体就绪后导航会重新折行，高度改变（Layout / GuaxugeBanner 同此举校准）
        // 注意：不能写 document.fonts?.ready.then(...)——可选链只护到 .ready，
        // 若 fonts 不存在，.then 仍会在 undefined 上调用而抛 TypeError。
        if (document.fonts?.ready) document.fonts.ready.then(observeStuck);
        window.addEventListener("load", observeStuck);
        // 导航高度是内容驱动的，resize 后需重建观察器（rootMargin 不可变）。
        window.addEventListener("resize", observeStuck, { passive: true });
        // View Transitions 跨页返回后顶栏高度可能不同（Layout 同此时机重算）
        document.addEventListener("astro:after-swap", observeStuck);
      }

      tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          // 面板 id 取 data-target（[slug].astro 上的属性名），
          // 与 aria-controls 一致；不要再用 data-tab（那是 components.html 的旧名）。
          const targetId = btn.getAttribute("data-target") || btn.getAttribute("aria-controls");
          if (!targetId) return;

          const isAlreadyActive = btn.classList.contains("active");
          activateTab(btn, targetId);

          // 如果已经处于激活状态又点击了 Tab，或者切换后视口在下方，平滑滚动至 tab 顶部
          if (tabsWrapper) {
            const rect = tabsWrapper.getBoundingClientRect();
            if (rect.top < 0 || isAlreadyActive) {
              tabsWrapper.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }
        });
      });

      /**
       * 激活一个 Tab。同步四个通道：
       *   - .active 类（样式）
       *   - aria-selected（读屏）
       *   - panel 的 hidden 属性（可访问性树里真正隐藏，而非仅 display:none）
       *   - roving tabIndex（整个 Tab 列表在 Tab 键序列中只占一个停留点）
       * 只切 .active 类会让 aria-selected 与 hidden 停留在初始值，
       * 读屏用户会听到「选中第一个」而实际看到第三个面板。
       */
      function activateTab(activeBtn, targetId) {
        tabBtns.forEach((b) => {
          const on = b === activeBtn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
          b.tabIndex = on ? 0 : -1;
        });
        tabPanels.forEach((p) => {
          const on = p.id === targetId;
          p.classList.toggle("active", on);
          if (on) p.removeAttribute("hidden");
          else p.setAttribute("hidden", "");
        });
      }

      // 左右方向键在 Tab 之间移动（WAI-ARIA Tabs 模式）
      const tabList = tabsWrapper?.querySelector(".tabs-inner") ?? tabsWrapper;
      tabList?.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const list = Array.from(tabBtns);
        let i = list.findIndex((b) => b.classList.contains("active"));
        if (i < 0) i = 0;
        i = e.key === "ArrowRight" ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
        const next = list[i];
        next.focus();
        const targetId = next.getAttribute("data-target") || next.getAttribute("aria-controls");
        if (targetId) activateTab(next, targetId);
        e.preventDefault();
      });

      // ========== 2. 爻变推演沙盒逻辑 ==========
      const lineItems = document.querySelectorAll(".sandbox-line-item");
      const resetBtn = document.getElementById("sandbox-reset-btn");
      const activeChangesText = document.getElementById("active-changes-text");

      const sbStatusBadge = document.getElementById("sb-status-badge");
      const sbResultUnicode = document.getElementById("sb-result-unicode");
      const sbResultName = document.getElementById("sb-result-name");
      const sbResultTrigrams = document.getElementById("sb-result-trigrams");
      const sbResultDesc = document.getElementById("sb-result-desc");
      const sbGotoLink = document.getElementById("sb-goto-link");

      function updateSandboxUI() {
        const changingPositions = [];
        for (let i = 0; i < 6; i++) {
          if (currentBits[i] !== originalBits[i]) {
            changingPositions.push(i + 1);
          }
        }

        // 更新每个爻条的视觉状态与指示器
        for (let pos = 1; pos <= 6; pos++) {
          const idx = pos - 1;
          const bitVal = currentBits[idx];
          const isChanged = bitVal !== originalBits[idx];

          const lineItem = document.querySelector(`.sandbox-line-item[data-pos="${pos}"]`);
          const ind = document.getElementById(`change-ind-${pos}`);
          const visWrap = document.getElementById(`line-vis-${pos}`);

          if (lineItem) {
            if (isChanged) {
              lineItem.classList.add("is-changed");
            } else {
              lineItem.classList.remove("is-changed");
            }
          }

          if (ind) {
            ind.textContent = isChanged ? "动爻" : "静";
            if (isChanged) ind.classList.add("active");
            else ind.classList.remove("active");
          }

          if (visWrap) {
            // 只切类，不注入 DOM：注入节点拿不到 Astro scoped 样式属性
            visWrap.classList.toggle("is-yin", bitVal === 0);
          }
        }

        // 更新变卦结果面板
        const key = currentBits.join("");
        const target = lookupMap[key];

        if (changingPositions.length === 0) {
          activeChangesText.textContent = "当前无动爻（静卦）";
          sbStatusBadge.textContent = "本卦原样（无动爻）";
          sbStatusBadge.classList.remove("changed");

          sbResultUnicode.textContent = currentSymbol;
          sbResultName.textContent = `${currentName}卦`;
          sbResultTrigrams.textContent = "当前本卦";
          sbResultDesc.textContent = "点击左侧任一爻线翻转阴阳，右侧将实时推演出对应的变卦（之卦），并给出走向提示。";

          sbGotoLink.classList.add("disabled");
          sbGotoLink.removeAttribute("href");
        } else {
          const changedNames = changingPositions.map((p) => linePosName(p as LinePos)).join("、");
          activeChangesText.textContent = `动爻：${changedNames}（共 ${changingPositions.length} 爻动）`;
          sbStatusBadge.textContent = `演化之卦 · ${changingPositions.length} 爻动`;
          sbStatusBadge.classList.add("changed");

          if (target) {
            sbResultUnicode.textContent = target.symbol || "☯";
            sbResultName.textContent = `${target.name}卦`;
            sbResultTrigrams.textContent = `${target.upperTrigram}${target.lowerTrigram} · 变卦`;
            sbResultDesc.textContent = `当本卦【${currentName}】在${changedNames}生发质变，将演变为第 ${target.id} 卦【${target.name}】。`;

            sbGotoLink.classList.remove("disabled");
            sbGotoLink.setAttribute("href", `/gua/${target.slug}`);
          }
        }
      }

      // 绑定每个爻的点击翻转事件
      lineItems.forEach((item) => {
        item.addEventListener("click", () => {
          const pos = parseInt(item.getAttribute("data-pos") || "0", 10);
          if (pos >= 1 && pos <= 6) {
            const idx = pos - 1;
            currentBits[idx] = currentBits[idx] === 1 ? 0 : 1;
            updateSandboxUI();
          }
        });
      });

      // ========== 3. 属性胶囊教学抽屉（双出口：胶囊本体与问号同属一个按钮） ==========
      const teaching = JSON.parse(teachingJson);
      const teachingDrawer = document.getElementById("teaching-drawer");
      const drawerLayerBadge = document.getElementById("drawer-layer-badge");
      const drawerTitle = document.getElementById("drawer-title");
      const drawerPlain = document.getElementById("drawer-plain");
      const drawerLogic = document.getElementById("drawer-logic");
      const drawerCite = document.getElementById("drawer-cite");
      const drawerLinksBlock = document.getElementById("drawer-links-block");
      const drawerLinks = document.getElementById("drawer-links");
      let drawerTrigger = null;

      function findTeachingModule(key) {
        const modules = Array.isArray(teaching.modules) ? teaching.modules : [];
        return modules.find((mod) => mod.key === key) || null;
      }

      function openTeachingDrawer(key, trigger) {
        if (!teachingDrawer) return;
        const module = key === "more" ? teaching.more : findTeachingModule(key);
        if (!module) return;
        drawerTrigger = trigger || null;

        if (drawerLayerBadge) {
          drawerLayerBadge.textContent = module.layer || "";
          drawerLayerBadge.hidden = !module.layer;
        }
        if (drawerTitle) drawerTitle.textContent = module.title || "";
        if (drawerPlain) drawerPlain.textContent = module.plain || "";
        if (drawerLogic) drawerLogic.textContent = module.logic || "";
        if (drawerCite) drawerCite.textContent = module.cite || "";

        const links = Array.isArray(module.links) ? module.links : [];
        if (drawerLinks) {
          drawerLinks.textContent = "";
          links.forEach((link) => {
            const li = document.createElement("li");
            if (link.href) {
              const a = document.createElement("a");
              a.href = link.href;
              a.textContent = `${link.label}：${link.value}`;
              li.appendChild(a);
            } else {
              li.textContent = `${link.label}：${link.value}`;
            }
            drawerLinks.appendChild(li);
          });
        }
        if (drawerLinksBlock) drawerLinksBlock.hidden = links.length === 0;

        teachingDrawer.showModal();
      }

      document.querySelectorAll(".js-meta-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          openTeachingDrawer(btn.getAttribute("data-dim"), btn);
        });
      });

      document.getElementById("drawer-close-btn")?.addEventListener("click", () => {
        teachingDrawer?.close();
      });

      // 点击遮罩区域关闭（<dialog> 原生支持 Esc，无需额外处理）
      teachingDrawer?.addEventListener("click", (event) => {
        const rect = teachingDrawer.getBoundingClientRect();
        const isInDialog =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isInDialog) teachingDrawer.close();
      });

      // 关闭后把焦点还给触发按钮（键盘用户不至于丢失位置）
      teachingDrawer?.addEventListener("close", () => {
        if (drawerTrigger && typeof drawerTrigger.focus === "function") {
          drawerTrigger.focus();
        }
      });

      // 绑定重置按钮
      if (resetBtn) {
        resetBtn.addEventListener("click", () => {
          currentBits = [...originalBits];
          updateSandboxUI();
        });
      }

    }
