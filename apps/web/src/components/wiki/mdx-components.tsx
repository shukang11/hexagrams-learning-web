import type { ComponentType, ReactNode, TableHTMLAttributes } from "react";
import { HexagramCompareView } from "@/components/wiki/interactive/hexagram-compare-view";
import { HexagramView } from "@/components/wiki/interactive/hexagram-view";
import { WuxingCycleView } from "@/components/wiki/interactive/wuxing-cycle-view";
import { YaoSandboxView } from "@/components/wiki/interactive/yao-sandbox-view";
import { YaoPositionDrillView } from "@/components/wiki/interactive/yao-position-drill-view";
import { YinYangBalanceView } from "@/components/wiki/interactive/yin-yang-balance-view";

/**
 * 表格的 DOM 包裹层，与 `.md` 路径对齐。
 *
 * `.md` 走自研渲染器，它会输出 `<div class="md-table-wrap"><table>…`；而 MDX 默认只输出裸
 * `<table>`。两者看起来差不多，差的恰恰是 `.doc-body .md-table-wrap` 的 `overflow-x: auto`
 * （见 `wiki-doc.css`）——少了它，宽表在窄屏会溢出容器而不是横向滚动。
 *
 * 「表 + 练」形态的正文必须是 `.mdx`（要挂答题组件），所以表格的两条路径必须产出同一个 DOM 契约。
 * 守卫见 `scripts/wiki-single-source.test.ts`（正文语法 ↔ 渲染器能力对账）。
 */
function DocTable({ children, ...rest }: TableHTMLAttributes<HTMLTableElement> & { children?: ReactNode }) {
  return (
    <div className="md-table-wrap">
      <table {...rest}>{children}</table>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- MDX 运行时 props 形态各异
export const wikiMdxComponents: Record<string, ComponentType<any>> = {
  // HTML 元素覆盖：保证 `.md` 与 `.mdx` 两条路径产出同一套 DOM 契约
  table: DocTable,
  Hexagram: HexagramView,
  HexagramView,
  HexagramCompare: HexagramCompareView,
  HexagramCompareView,
  YaoSandbox: YaoSandboxView,
  YaoSandboxView,
  YaoPositionDrill: YaoPositionDrillView,
  YaoPositionDrillView,
  YinYangBalance: YinYangBalanceView,
  YinYangBalanceView,
  WuxingCycle: WuxingCycleView,
  WuxingCycleView,
};
