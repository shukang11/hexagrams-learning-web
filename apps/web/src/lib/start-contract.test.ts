import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const webRoot = join(import.meta.dir, "..");
const startHook = join(webRoot, "hooks", "use-start-page.ts");
const startDir = join(webRoot, "hooks", "start");

describe("/start 页交互契约（Next）", () => {
  it("StartPage 通过 useStartPage hook 初始化，不直接 import scripts/start", () => {
    const src = readFileSync(join(webRoot, "components", "start", "start-page.tsx"), "utf8");
    expect(src).not.toMatch(/initStartPage/);
    expect(src).not.toMatch(/scripts\/start/);
    expect(src).toMatch(/useStartPage/);
    expect(src).toMatch(/CoinCastPanel/);
    expect(src).toMatch(/ManualCastPanel/);
    expect(src).toMatch(/NumberCastPanel/);
    expect(src).toMatch(/TimeCastPanel/);
  });

  it("四模式均为 React 面板；hooks/start 仅保留 cast-mode", () => {
    const hook = readFileSync(startHook, "utf8");
    expect(hook).not.toMatch(/initManualCast|initCoinCast|initNumberAndTimeCast|dataset\.startBound/);
    expect(hook).toMatch(/useCastMode/);
    expect(hook).toMatch(/question/);
    for (const f of ["manual-cast.ts", "number-time-cast.ts", "coin-cast.ts", "hexagram-pair-preview.ts", "session.ts", "dom.ts"]) {
      expect(existsSync(join(startDir, f))).toBe(false);
    }
    expect(existsSync(join(startDir, "cast-mode.ts"))).toBe(true);
  });

  it("问事与跳转真源在 start-cast-navigation；面板不 getElementById", () => {
    const nav = readFileSync(join(webRoot, "lib", "start-cast-navigation.ts"), "utf8");
    expect(nav).toMatch(/buildResultHref/);
    for (const panel of ["coin-cast-panel.tsx", "manual-cast-panel.tsx", "number-cast-panel.tsx", "time-cast-panel.tsx"]) {
      const src = readFileSync(join(webRoot, "components", "start", panel), "utf8");
      expect(src).not.toMatch(/getElementById/);
      expect(src).toMatch(/goToResult/);
    }
  });
});
