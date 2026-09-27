// 起卦台（/start）客户端入口。
// 四个模式各自独立初始化，共享「爻位展开 / 本变预览 / 问事跳转」三件公共设施。
import { listHexagrams } from "@hlw/data/summary";
import { initCoinCast } from "./coin-cast";
import { initManualCast } from "./manual-cast";
import { initNumberAndTimeCast } from "./number-time-cast";
import { initQuestionInput } from "./session";
import { initTabs, type CastMode } from "./tabs";

const summaryMap = new Map(listHexagrams().map((h) => [h.id, h.name]));
const nameOf = (id: number): string => summaryMap.get(id) ?? `第${id}卦`;

export function initStartPage(): void {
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
