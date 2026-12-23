import { describe, expect, it } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { drillIds } from "@hlw/core";
import {
  CURRICULUM_DRILL_STATUS,
  PENDING_DRILL_REASONS,
  specForDrill,
} from "../components/wiki/interactive/drills/drill-specs";

const sandboxSrc = readFileSync(
  join(import.meta.dir, "..", "components", "wiki", "interactive", "yao-sandbox-view.tsx"),
  "utf8",
);

describe("Wiki 六爻沙盒（YaoSandboxView）", () => {
  it("输出与 wiki-interactive.css 对齐的 DOM 契约，并用 HexagramFigure 作右侧主卦画", () => {
    const required = [
      "line-visual",
      "bar-yang",
      "bar-yin",
      "is-changed",
      "result-top",
      "status-indicator",
      "result-card",
      "view-detail-link",
      "HexagramFigure",
      "ladder-items",
      "action-tip",
    ];
    const missing = required.filter((s) => !sandboxSrc.includes(s));
    expect(missing).toEqual([]);
    expect(sandboxSrc).toContain("sandbox-result-figure");
    expect(sandboxSrc).not.toMatch(/hexagram-figure-slot/);
  });
});

/**
 * 题组 ↔ 交互壳的对账。
 *
 * 为什么必须有一条门禁：`packages/core` 的注册表只保证「题组存在」，不保证它**被接上页面**。
 * 一个题组登记了、正文也引用了，却没有任何壳认领时，页面会掉进「未登记」或空白——
 * 而 build 与其它单测全绿（它们只查引用与数据）。这与 AGENTS.md §5 第 6 条同族：
 * 「声明了」不等于「接线了」。
 *
 * 本文件把接线表变成可对账的事实：
 *   1. 注册表每个 id 都必须有落点（壳或显式 pending），不能漏；
 *   2. 接线表不能留已不存在的死条目（否则会掩盖「改名后忘了接线」）；
 *   3. pending 必须写理由（页面上要说人话）；
 *   4. 今天是**全部已接线、0 pending**——保留 pending 分支是为了将来新增题组时
 *      有个「先说没做」的合法落点，而不是把未接线的题静默渲染成空白题板。
 */
describe("答题组件：题组接线对账", () => {
  const registered = drillIds();

  it("注册表里每个题组都有落点（壳或 pending），一个都不能漏", () => {
    const missing = registered.filter((id) => !(id in CURRICULUM_DRILL_STATUS));
    expect(
      missing,
      "以下题组在注册表里存在，但没有任何交互壳认领：请在 drill-specs.ts 接线，或登记为 pending 并写明理由",
    ).toEqual([]);
  });

  it("接线表没有死条目（题组改名/删除后必须同步）", () => {
    const stale = Object.keys(CURRICULUM_DRILL_STATUS).filter((id) => !registered.includes(id));
    expect(stale, "接线表里的题组已不在注册表里，请删除或改名").toEqual([]);
  });

  it("pending 的题组必须写明二期理由", () => {
    const pending = Object.entries(CURRICULUM_DRILL_STATUS)
      .filter(([, status]) => status === "pending")
      .map(([id]) => id);
    const missing = pending.filter((id) => (PENDING_DRILL_REASONS[id] ?? "").trim().length === 0);
    expect(missing, "pending 题组缺理由：页面上会只剩「敬请期待」四个字").toEqual([]);
    // 理由表同样不能留死条目
    expect(Object.keys(PENDING_DRILL_REASONS).filter((id) => !pending.includes(id))).toEqual([]);
  });

  it("全部题组都已接线：12/12，0 pending", () => {
    const all = drillIds();
    // 数字钉死：新增题组时这条会红，逼作者回头补壳与对账，而不是悄悄留一个 pending。
    expect(all.length, "核心注册表的题组数变了：请同步接线表与冒烟覆盖").toBe(12);

    const pending = Object.entries(CURRICULUM_DRILL_STATUS)
      .filter(([, status]) => status === "pending")
      .map(([id]) => id);
    expect(pending, "以下题组仍挂在 pending 上").toEqual([]);

    const unwired = all.filter((id) => specForDrill(id) === null);
    expect(unwired, "以下题组没有可渲染的壳（页面上会掉进「二期开放」）").toEqual([]);

    // 每个题组都要能造出首题：spec 的 initialKey 是构建期预渲染的锚点，
    // 写错（如给六神填了一个卦序）只会在真实页面上炸，这里先拦住。
    const broken = all.filter((id) => {
      const spec = specForDrill(id);
      if (!spec) return true;
      try {
        if (spec.shell === "line-mark") return spec.drill.itemOf(spec.initialHexagramId) == null;
        if (spec.shell === "line-pair") return spec.drill.itemOf(spec.initialHexagramId) == null;
        if (spec.shell === "relation-board") return spec.drill.itemOf(spec.initialHexagramId) == null;
        return spec.drill.itemOf(spec.initialKey) == null;
      } catch {
        return true;
      }
    });
    expect(broken, "以下题组的首题造不出来（initialKey / initialHexagramId 对不上题组）").toEqual(
      [],
    );
  });

  it("壳文件都带 \"use client\"（答题是交互，不能退化成静态 HTML）", () => {
    const dir = join(import.meta.dir, "..", "components", "wiki", "interactive", "drills");
    const shells = readdirSync(dir)
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => ({ f, src: readFileSync(join(dir, f), "utf8") }));
    expect(shells.length).toBeGreaterThan(0);
    const missing = shells.filter(({ src }) => !src.startsWith('"use client";')).map(({ f }) => f);
    expect(missing).toEqual([]);
  });
});
