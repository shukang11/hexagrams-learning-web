/**
 * 首页（/）客户端控制器 —— 由 pages/index.astro 的 <script> 块抽离而来（原第 472–514 行）。
 *
 * 职责：把示例问句填进输入框，并把「开始起卦」连同问事文本带到 /start?q=…。
 *
 * ⚠️ 为何导出 `initHomePage()` 供页面显式调用（而非靠顶层副作用）：
 * 抽离前，页面 `<script>` 的全部逻辑包在 `DOMContentLoaded` 监听里，
 * 模块本身**没有顶层可观测语句**。搬入独立模块后，这类「只声明、不执行」的
 * 模块有被构建器整体摇掉的风险，且是否产出会随打包策略静默变化。
 * 改为页面显式 `initHomePage()`，与 `scripts/start/index.ts` 的 `initStartPage()`
 * 一致：顶层存在可观测调用，产出与否不再依赖副作用推断。
 *
 * 行为等价说明：原实现把绑定放在 `DOMContentLoaded` 回调里；
 * 本模块由页面 `<script type="module">` 加载，模块脚本**天然延迟到 DOM 解析完**
 * 才执行（defer 语义），故直接在 `initHomePage()` 内绑定等价，且不会漏掉元素。
 *
 * 回归守护：`lib/home-contract.test.ts` 断言页面显式调用了本函数，
 * 且产物 HTML 中确实含首页交互逻辑（防退回成「静默不产出」）。
 */

function fillQuestion(text: string): void {
  const input = document.getElementById("home-question-input") as HTMLInputElement | null;
  if (input) {
    input.value = text;
    input.focus();
  }
}

function goToStartWithQuestion(): void {
  const input = document.getElementById("home-question-input") as HTMLInputElement | null;
  const q = input && input.value ? input.value.trim() : "";
  if (q) {
    window.location.href = `/start?q=${encodeURIComponent(q)}`;
  } else {
    window.location.href = "/start";
  }
}

/** 绑定首页交互；由页面 `<script>` 显式调用（见文件头说明）。 */
export function initHomePage(): void {
  // 幂等 + View Transitions 兑底。
  // 全站启用 <ClientRouter />（components/Layout.astro）：从站内其它页点链接回到 /
  // 时 Astro 只替换 <body> 并派发 astro:page-load，**不会重新求值本模块**；
  // 漏挂 = 首页的「开始起卦」与示例问句全部无响应（页面不报错）。
  // 幂等以页面根容器标记为界，避免首次加载与 page-load 重复绑定。
  const root = document.querySelector<HTMLElement>(".home-hero-viewport");
  if (!root || root.dataset.homeBound === "1") return;
  root.dataset.homeBound = "1";

  const startBtn = document.getElementById("btn-home-start");
  if (startBtn) {
    startBtn.addEventListener("click", goToStartWithQuestion);
  }

  const input = document.getElementById("home-question-input") as HTMLInputElement | null;
  if (input) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        goToStartWithQuestion();
      }
    });
  }

  const tags = document.querySelectorAll(".js-sample-tag");
  tags.forEach((tag) => {
    tag.addEventListener("click", () => {
      const text = tag.getAttribute("data-question");
      if (text) fillQuestion(text);
    });
  });
}

// View Transitions：跨页导航回到 / 后模块不会重新求值，必须在此重绑（幂等，见 initHomePage 头部说明）。
document.addEventListener("astro:page-load", initHomePage);
