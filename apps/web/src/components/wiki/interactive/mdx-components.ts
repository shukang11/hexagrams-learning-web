// apps/web/src/components/wiki/interactive/mdx-components.ts
// MDX 全局免 import 组件注册表
import HexagramView from "./HexagramView.astro";
import HexagramCompareView from "./HexagramCompareView.astro";
import YaoSandboxView from "./YaoSandboxView.astro";

export const interactiveComponents = {
  Hexagram: HexagramView,
  HexagramView,
  HexagramCompare: HexagramCompareView,
  HexagramCompareView,
  YaoSandbox: YaoSandboxView,
  YaoSandboxView,
};
