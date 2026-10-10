import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const viewPath = join(import.meta.dir, "..", "components", "gua", "gua-detail-view.tsx");

describe("/gua/[slug] 卦详 parity 契约（Next）", () => {
  it("使用 buildTeachingPayload 并传入 GuaDetailTeachingProvider", () => {
    const src = readFileSync(viewPath, "utf8");
    expect(src).toMatch(/buildTeachingPayload/);
    expect(src).toMatch(/GuaDetailTeachingProvider\s+teaching=\{teaching\}/);
    expect(src).not.toMatch(/teachingJson:\s*"\{\}"/);
  });

  it("卦详交互由 React 组件承担，不再挂载 gua-detail-client 引导脚本", () => {
    const src = readFileSync(viewPath, "utf8");
    expect(src).not.toMatch(/GuaDetailBoot/);
    expect(src).not.toMatch(/gua-detail-client/);
    expect(src).toMatch(/GuaDetailTeachingProvider/);
    expect(src).toMatch(/EvolutionSandbox/);
  });

  it("挂载 HeroPanoramic 与完整 Tab 区块组件", () => {
    const src = readFileSync(viewPath, "utf8");
    for (const name of ["HeroPanoramic", "RelationMatrix", "EvolutionSandbox", "YaoListSection", "SymbolismSection"]) {
      expect(src).toContain(name);
    }
    expect(src).toMatch(/GuaDetailTabbedContent/);
    expect(src).toMatch(/xugua-chain-box/);
  });

  it("卦详 Tab 由 GuaDetailTabbedContent 控制", () => {
    const src = readFileSync(viewPath, "utf8");
    expect(src).toMatch(/GuaDetailTabbedContent/);
  });
});
