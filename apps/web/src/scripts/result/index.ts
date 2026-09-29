/**
 * /result 页客户端控制器 —— 由 pages/result.astro 的 <script> 块机械搬移而来（原第 575–923 行）。
 *
 * 职责：解析分享链接 → 取本/变卦详情 → 渲染排盘、动爻爻辞、判定摘要与提示词预览 → 绑定复制/下载/重卦事件。
 * 详见 docs/architecture.md §3 主链路；数据契约由 lib/result-contract.test.ts 守护。
 */
  import {
    buildPromptTemplate,
    buildJsonTemplate,
    changedLineValue,
    isYangLine,
    sharePayloadToCastingResult,
    lineTitle,
    type CastingResult,
    type HexagramDetail,
    type LinePos,
    type LineValue,
    type SharePayload,
  } from "@hlw/core";
  import { fetchHexagramDetail, extractDaxiang } from "../../lib/hexagram-detail";
  import { copyText } from "../../lib/copy";
  import { buttonHtml } from "../../lib/dom-atoms";
  import { showToast } from "../../lib/toast";
  import { getQuestionFromSearch, parseShareFromLocation, startHrefForSource } from "../../lib/url";
  // ⏸️ saveHistory 导入已随本地留档一同暂停（2026-09-27，因 /history 屏蔽）。
  // 恢复留档时需同时恢复下面这行 import：
  //   import { saveHistory } from "../../lib/storage";

  type OutputFormat = "prompt" | "text" | "json";

  let currentResult: CastingResult | null = null;
  let primaryDetail: HexagramDetail | null = null;
  let changedDetail: HexagramDetail | null = null;
  let currentFormat: OutputFormat = "prompt";

  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

  // showToast 已上移至 lib/toast.ts（原为本页私有，与 /history 各存一份）。
  // 本页只负责「什么时候提示什么」，不再管「怎么显示」。

  /** 渲染一列六爻：自上而下（上爻在前），动爻以 accent 强调 + 文字标记（§6 不只靠颜色）。 */
  function renderYaoList(container: HTMLElement | null, lines: LineValue[], changing: readonly LinePos[]) {
    if (!container) return;
    container.innerHTML = "";
    for (let i = 5; i >= 0; i--) {
      const value = lines[i]!;
      const position = (i + 1) as LinePos;
      const isYang = isYangLine(value);
      const isMoving = changing.includes(position);

      const row = document.createElement("div");
      row.className = `yao-strip-item${isMoving ? " is-moving" : ""}`;

      const tag = document.createElement("span");
      tag.className = "yao-pos-tag";
      tag.textContent = lineTitle(value, position);

      const graphic = document.createElement("div");
      graphic.className = `yao-graphic${isYang ? "" : " is-broken"}`;
      if (isYang) {
        graphic.append(document.createElement("span"));
      } else {
        graphic.append(document.createElement("span"), document.createElement("span"));
      }

      const motion = document.createElement("span");
      motion.className = "yao-motion-tag";
      motion.textContent = isMoving ? "动爻" : "";

      row.append(tag, graphic, motion);
      container.append(row);
    }
  }

  /** 变卦爻值：老阳(9)→少阳(7)，老阴(6)→少阴(8)，即动爻翻转。判定与翻转均走 core。 */
  function changedLinesOf(lines: LineValue[]): LineValue[] {
    return lines.map(changedLineValue);
  }

  function renderYaoCi(result: CastingResult, detail: HexagramDetail | null) {
    const container = $("moving-yaoci-container");
    if (!container) return;
    container.innerHTML = "";

    if (result.changingLines.length === 0) {
      const empty = document.createElement("p");
      empty.className = "yaoci-empty";
      empty.textContent = "六爻皆静，无动爻。以本卦卦辞与大象断之。";
      container.append(empty);
      return;
    }

    for (const position of result.changingLines) {
      const idx = position - 1;
      const value = result.lines[idx]!;
      const isYang = value === 9;

      const card = document.createElement("article");
      card.className = "yaoci-card";

      const header = document.createElement("div");
      header.className = "yaoci-header";
      const tag = document.createElement("span");
      tag.className = "yaoci-tag";
      tag.textContent = `${lineTitle(value, position)} · ${isYang ? "老阳变阴" : "老阴变阳"}`;
      header.append(tag);

      const text = document.createElement("p");
      text.className = "yaoci-text";
      text.textContent = detail?.yaoci?.[idx] ?? "该爻爻辞暂缺，请查阅原典。";

      card.append(header, text);
      container.append(card);
    }
  }

  function renderRuleSummary(result: CastingResult) {
    const summaryEl = $("rule-summary");
    if (!summaryEl) return;
    const count = result.changingLines.length;
    const labels = result.changingLines.map((p) => lineTitle(result.lines[p - 1]!, p));
    const rules: Record<number, string> = {
      0: "以本卦卦辞断。",
      1: "以本卦该动爻爻辞为主断。",
      2: "以本卦两动爻爻辞断，以上位者为主。",
      3: "以本卦卦辞为主、变卦卦辞为辅。",
      4: "以变卦两不变爻爻辞断，以下位者为主。",
      5: "以变卦不变之爻爻辞断。",
      6: "乾坤用九/用六，其余卦以变卦卦辞断。",
    };
    const moving = count ? `（${labels.join("、")}）` : "";
    summaryEl.innerHTML = "";
    const strong = document.createElement("strong");
    strong.textContent = `当前 ${count} 个动爻${moving}`;
    summaryEl.append("断卦重心：", strong, ` 规则判定：${rules[count]}`);
  }

  function currentOutputText(): string {
    if (!currentResult || !primaryDetail) return "";
    if (currentFormat === "json") {
      return buildJsonTemplate(currentResult, primaryDetail, changedDetail ?? undefined);
    }
    if (currentFormat === "text") {
      const lines = [
        `本卦：${primaryDetail.name}（第${primaryDetail.id}卦）`,
        `动爻：${currentResult.changingLines.length ? currentResult.changingLines.map((p) => lineTitle(currentResult.lines[p - 1]!, p)).join("、") : "无"}`,
        `变卦：${changedDetail ? `${changedDetail.name}（第${changedDetail.id}卦）` : "无变卦"}`,
        "",
        `卦辞：${primaryDetail.guaci}`,
        `大象：${extractDaxiang(primaryDetail.xiang) || "—"}`,
      ];
      return lines.join("\n");
    }
    return buildPromptTemplate(currentResult, primaryDetail);
  }

  function updatePromptPreview() {
    const previewEl = $("ai-prompt-preview");
    if (!previewEl) return;
    previewEl.textContent = currentOutputText();
  }

  function fillCard(prefix: "primary" | "changed", detail: HexagramDetail | null) {
    const nameEl = $(`${prefix}-name`);
    const natureEl = $(`${prefix}-nature`);
    const guaciEl = $(`${prefix}-guaci`);
    const xiangEl = $(`${prefix}-xiang`);

    if (!detail) {
      if (nameEl) nameEl.textContent = "无变卦";
      if (natureEl) natureEl.textContent = "六爻皆静，纯依本卦彖象占之。";
      if (guaciEl) guaciEl.textContent = "—";
      if (xiangEl) xiangEl.textContent = "—";
      return;
    }
    if (nameEl) nameEl.textContent = `${detail.name}（第 ${detail.id} 卦）`;
    if (natureEl) natureEl.textContent = `上${detail.upperTrigram} 下${detail.lowerTrigram}`;
    if (guaciEl) guaciEl.textContent = detail.guaci || "—";
    if (xiangEl) xiangEl.textContent = extractDaxiang(detail.xiang) || "—";
  }

  function renderView(result: CastingResult, pDet: HexagramDetail | null, cDet: HexagramDetail | null, question?: string) {
    const titleEl = $("result-query-title");
    if (titleEl) titleEl.textContent = question ? `问事：${question}` : "观象明理 · 心诚自应";

    const timeEl = $("result-time");
    if (timeEl) {
      const dateStr = new Date().toLocaleString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      const sourceText =
        result.source === "random" ? "随机起卦" : result.source === "manual" ? "手动录入" : result.source === "number" ? "数字起卦" : "时间起卦";
      timeEl.textContent = `推演于 ${dateStr} · ${sourceText}`;
    }

    // 「重新起卦」保留原模式：把本次 src 映射回 /start 的 mode 深链（random→coin）。
    const recastBtn = $("btn-recast") as HTMLAnchorElement | null;
    if (recastBtn) recastBtn.href = startHrefForSource(result.source);

    fillCard("primary", pDet);
    // 无动爻时 changesHexagramId === primaryHexagramId，变卦区按静卦语义展示。
    const hasChanged = result.changingLines.length > 0;
    fillCard("changed", hasChanged ? cDet : null);
    renderYaoList($("primary-yao-list"), result.lines, result.changingLines);
    renderYaoList($("changed-yao-list"), hasChanged ? changedLinesOf(result.lines) : result.lines, []);
    renderYaoCi(result, pDet);
    renderRuleSummary(result);

    const pathTitle = $("knowledge-path-title");
    if (pathTitle && pDet) pathTitle.textContent = `深入研习本卦：${pDet.name}`;
    const pathDesc = $("knowledge-path-desc");
    if (pathDesc && pDet) {
      pathDesc.textContent = `继续探究${pDet.name}的卦德、卦变与五行生克，以及它在错综互卦网络中的坐标。`;
    }
    const detailBtn = $("btn-goto-detail") as HTMLAnchorElement | null;
    if (detailBtn && pDet) detailBtn.href = `/gua/${pDet.slug}`;

    updatePromptPreview();
  }

  function renderNotice(html: string, variant: "empty" | "error") {
    const statusEl = $("result-status");
    if (!statusEl) return;
    statusEl.className = "loading-state";
    const box = document.createElement("div");
    // 显式两份类名（不用 `result-notice--${variant}` 拼接）：
    // 类名必须以完整静态字符串出现，插值拼接会让「未定义类」门禁无法判定。
    box.className = variant === "error" ? "result-notice result-notice--error" : "result-notice";
    box.innerHTML = html;
    statusEl.replaceChildren(box);
  }

  function setupEvents() {
    $("btn-copy-link")?.addEventListener("click", async () => {
      try {
        await copyText(window.location.href);
        showToast("复现链接已复制");
      } catch {
        showToast("复制失败，请手动复制浏览器地址栏");
      }
    });

    $("btn-copy-ai")?.addEventListener("click", async () => {
      const text = currentOutputText();
      if (!text) return;
      try {
        await copyText(text);
        showToast("内容已复制，可直接粘贴给 AI");
      } catch {
        showToast("复制失败，请手动选中文案复制");
      }
    });

    $("btn-download")?.addEventListener("click", () => {
      const text = currentOutputText();
      if (!text) return;
      const ext = currentFormat === "json" ? "json" : "txt";
      const blob = new Blob([text], { type: currentFormat === "json" ? "application/json" : "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hexagram-result.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("文件已下载");
    });

    document.querySelectorAll<HTMLInputElement>('input[name="export-fmt"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        if (!radio.checked) return;
        currentFormat = radio.value as OutputFormat;
        updatePromptPreview();
      });
    });

    const ruleToggle = $("btn-toggle-rule");
    const ruleTable = $("rule-table");
    ruleToggle?.addEventListener("click", () => {
      const open = ruleTable?.hasAttribute("hidden") ?? false;
      if (open) ruleTable?.removeAttribute("hidden");
      else ruleTable?.setAttribute("hidden", "");
      ruleToggle.setAttribute("aria-expanded", String(open));
      ruleToggle.textContent = open ? "收起判定表" : "查看 0–6 动爻判定表";
    });
  }

  async function init() {
    const statusEl = $("result-status");
    const panelEl = $("result-panel");

    // 幂等守卫：View Transitions 下 astro:page-load 会在首次加载后再次触发，
    // 而本函数会绑定 setupEvents() 的监听器 —— 无守卫则复制/下载/重卦按钮被重复绑定。
    // 以页面根容器上的标记为准（换 body 后标记不存在，跨页导航进来能正常重跑）。
    const root = document.querySelector<HTMLElement>(".result-page-wrap");
    if (!root || root.dataset.resultBound === "1") return;
    root.dataset.resultBound = "1";

    const payload: SharePayload | null = parseShareFromLocation(window.location.search);
    if (!payload) {
      renderNotice(
        `<p>未检测到有效的卦象参数，或该分享链接已失效。</p>
         ${buttonHtml("前往起卦", { href: "/start", variant: "primary" })}`,
        "empty",
      );
      return;
    }

    try {
      const result = sharePayloadToCastingResult(payload);
      currentResult = result;

      const [pDet, cDet] = await Promise.all([
        fetchHexagramDetail(result.primaryHexagramId),
        result.changedHexagramId ? fetchHexagramDetail(result.changedHexagramId) : Promise.resolve(null),
      ]);
      primaryDetail = pDet;
      changedDetail = cDet;

      const question = getQuestionFromSearch(window.location.search);

      // 本地留档：⏸️ 暂停中（2026-09-27）。
      // 原因：/history 页面已屏蔽（移入 src/pages-archived/），而它是读取 / 导出 / 清空
      // 本地记录的唯一入口。若本处继续写入，用户数据会静默累积在 IndexedDB 里
      // 却无任何 UI 可读、可导、可删——等同制造数据黑洞。
      // 故屏蔽期间“既不读也不写”，待 /history 重新设计后连同新的信息架构一起恢复。
      // 决策记录：.agents/notes/implemented/2026-09-27-history-page-shelved.md
      //
      // 恢复方式：取消下方注释即可。saveHistory 接收 CastingResult，
      // 签名与去重由 lib/storage 内部完成；失败不影响主线。
      // try {
      //   await saveHistory(result);
      // } catch (err) {
      //   console.warn("保存历史记录失败", err);
      // }

      renderView(result, pDet, cDet, question);

      if (statusEl) statusEl.hidden = true;
      if (panelEl) panelEl.hidden = false;
      setupEvents();
    } catch (err) {
      console.error("加载卦象结果失败", err);
      renderNotice(
        `<p>卦象数据解析失败，可能是链接参数损坏或网络中断。</p>
         ${buttonHtml("前往起卦", { href: "/start", variant: "primary" })}`,
        "error",
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // View Transitions 兑底：全站启用 <ClientRouter />（components/Layout.astro），
  // 从站内其它页点链接进入 /result 时 Astro 只替换 <body> 并派发 astro:page-load，
  // **不会重新求值本模块**；漏挂 = 整页永远停在「正在推演卦象…」加载态。
  // 幂等：init 以页面根容器 .result-page-wrap 上的 data-result-bound 为界。
  document.addEventListener("astro:page-load", init);
