import { describe, expect, it } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const libDir = join(import.meta.dir);

const ALLOWED_LIB_TESTS = new Set([
  "gua-detail-contract.test.ts",
  "gua-index-contract.test.ts",
  "home-contract.test.ts",
  "lib-test-scope.test.ts",
  "result-contract.test.ts",
  "start-contract.test.ts",
  "wiki-interactive-contract.test.ts",
]);

describe("apps/web lib 测试范围", () => {
  it("单元测试仅在 @hlw/web-shared；本目录只保留契约测试", () => {
    const tests = readdirSync(libDir).filter((f) => f.endsWith(".test.ts"));
    const unexpected = tests.filter((f) => !ALLOWED_LIB_TESTS.has(f));
    expect(unexpected).toEqual([]);
  });
});
