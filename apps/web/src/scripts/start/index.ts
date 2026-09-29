// 起卦台（/start）客户端入口。
// 四个模式各自独立初始化，共享「爻位展开 / 本变预览 / 问事跳转」三件公共设施。
//
// ⚠️ 三个必须遵守的时机契约（与 scripts/gua-index/index.ts 同源，见其文件头说明）：
//   1. 用 `readyState` 守卫替代裸 `DOMContentLoaded` 监听——本模块被 Astro 打包后是
//      普通 ES 模块，可能在 DOM 已就绪之后才求值，此时 DOMContentLoaded 永不再触发。
//   2. 必须挂 `astro:page-load` 兜底。全站启用了 <ClientRouter />（components/Layout.astro），
//      从站内其它页点链接进入 /start 时，Astro 只替换 <body> 并派发 astro:page-load，
//      **不会重新求值本模块**；漏挂 = 铜钱/手动/数字/时间四模式与所有按钮全部静默失效
//      （页面不报错，`bun test` 与 `astro build` 全绿）。
//   3. 必须幂等。首次硬加载会执行一次，跨页导航后 page-load 还会再调一次；
//      无守卫会重复绑定监听器，点一次摇掷触发两遍（第二遍被 isTossing 挡掉，
//      表现为「点了只响应一次」或「闪一下没反应」）。
import { listHexagrams } from "@hlw/data/summary";
import { initCoinCast } from "./coin-cast";
import { initManualCast } from "./manual-cast";
import { initNumberAndTimeCast } from "./number-time-cast";
import { initQuestionInput } from "./session";
import { initTabs, type CastMode } from "./tabs";

const summaryMap = new Map(listHexagrams().map((h) => [h.id, h.name]));
const nameOf = (id: number): string => summaryMap.get(id) ?? `第${id}卦`;

export function initStartPage(): void {
  // 幂等守卫：以页面根容器上的标记为准。View Transitions 每次换 body 都会带一个全新的
  // .start-container，所以跨页导航进来时标记不存在、会正常重绑；而同一次加载内的重复调用
  // （readyState 分支 + page-load）则直接返回。
  const root = document.querySelector<HTMLElement>(".start-container");
  if (!root || root.dataset.startBound === "1") return;
  root.dataset.startBound = "1";

  initQuestionInput();

  // 铜钱模式首屏即可摇掷；其余三模式的面板预览只在切入时刷新，
  // 避免用户没打开面板就发起农历换算（与重构前 switchTab 的语义一致）。
  initCoinCast();
  const refreshManual = initManualCast(nameOf);
  const { number: refreshNumber, time: refreshTime } = initNumberAndTimeCast(nameOf);

  const refreshOnEnter: Partial<Record<CastMode, () => void>> = {
    manual: refreshManual,
    number: refreshNumber,
    time: refreshTime,
  };

  initTabs((mode) => refreshOnEnter[mode]?.());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initStartPage);
} else {
  initStartPage();
}
// View Transitions：跨页导航进入 /start 后模块不会重新求值，必须在此重绑（幂等，见文件头 ⚠️ 2/3）。
document.addEventListener("astro:page-load", initStartPage);
