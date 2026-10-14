import type { ComponentType } from "react";
import { HexagramCompareView } from "@/components/wiki/interactive/hexagram-compare-view";
import { HexagramView } from "@/components/wiki/interactive/hexagram-view";
import { WuxingCycleView } from "@/components/wiki/interactive/wuxing-cycle-view";
import { YaoSandboxView } from "@/components/wiki/interactive/yao-sandbox-view";
import { YinYangBalanceView } from "@/components/wiki/interactive/yin-yang-balance-view";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- MDX 运行时 props 形态各异
export const wikiMdxComponents: Record<string, ComponentType<any>> = {
  Hexagram: HexagramView,
  HexagramView,
  HexagramCompare: HexagramCompareView,
  HexagramCompareView,
  YaoSandbox: YaoSandboxView,
  YaoSandboxView,
  YinYangBalance: YinYangBalanceView,
  YinYangBalanceView,
  WuxingCycle: WuxingCycleView,
  WuxingCycleView,
};
