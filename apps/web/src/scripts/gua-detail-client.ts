// @ts-nocheck
export function initGuaDetailClient(config) {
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

      tabBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const targetId = btn.getAttribute("data-tab");
          if (!targetId) return;

          const isAlreadyActive = btn.classList.contains("active");

          tabBtns.forEach((b) => b.classList.remove("active"));
          tabPanels.forEach((p) => p.classList.remove("active"));

          btn.classList.add("active");
          const panel = document.getElementById(targetId);
          if (panel) {
            panel.classList.add("active");
          }

          // 如果已经处于激活状态又点击了 Tab，或者切换后视口在下方，平滑滚动至 tab 顶部
          if (tabsWrapper) {
            const rect = tabsWrapper.getBoundingClientRect();
            if (rect.top < 0 || isAlreadyActive) {
              tabsWrapper.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }
        });
      });

      // ========== 2. 爻变推演沙盒逻辑 ==========
      const lineItems = document.querySelectorAll(".sandbox-line-item");
      const resetBtn = document.getElementById("sandbox-reset-btn");
      const activeChangesText = document.getElementById("active-changes-text");

      const sbStatusBadge = document.getElementById("sb-status-badge");
      const sbResultUnicode = document.getElementById("sb-result-unicode");
      const sbResultId = document.getElementById("sb-result-id");
      const sbResultName = document.getElementById("sb-result-name");
      const sbResultTrigrams = document.getElementById("sb-result-trigrams");
      const sbResultDesc = document.getElementById("sb-result-desc");
      const sbGotoLink = document.getElementById("sb-goto-link");

      const POS_NAMES = { 1: "初爻", 2: "二爻", 3: "三爻", 4: "四爻", 5: "五爻", 6: "上爻" };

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
          sbResultId.textContent = `第 ${currentId} 卦`;
          sbResultName.textContent = `${currentName}卦`;
          sbResultTrigrams.textContent = "当前本卦";
          sbResultDesc.textContent = "点击左侧任一爻线翻转阴阳，右侧将实时推演出对应的变卦（之卦），并给出走向提示。";

          sbGotoLink.classList.add("disabled");
          sbGotoLink.removeAttribute("href");
        } else {
          const changedNames = changingPositions.map((p) => POS_NAMES[p]).join("、");
          activeChangesText.textContent = `动爻：${changedNames}（共 ${changingPositions.length} 爻动）`;
          sbStatusBadge.textContent = `演化之卦 · ${changingPositions.length} 爻动`;
          sbStatusBadge.classList.add("changed");

          if (target) {
            sbResultUnicode.textContent = target.symbol || "☯";
            sbResultId.textContent = `第 ${target.id} 卦`;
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
