import { describe, expect, test } from "bun:test";
import { castManual, castRandom } from "./casting";

describe("castManual", () => {
  test("throws when lines length is not 6", () => {
    expect(() => castManual([6, 7, 8] as never)).toThrow("六爻必须恰好 6 条");
  });

  test("detects changing lines correctly", () => {
    const result = castManual([6, 7, 8, 9, 7, 8]);
    expect(result.changingLines).toEqual([1, 4]);
  });
});

describe("castRandom", () => {
  test("uses 3-coin mapping and returns stable shape", () => {
    const fixed = [0.1, 0.1, 0.1, 0.9, 0.9, 0.9, 0.1, 0.9, 0.1, 0.9, 0.1, 0.9];
    let idx = 0;
    const randomFn = () => fixed[idx++ % fixed.length]!;
    const result = castRandom(randomFn);
    expect(result.lines).toHaveLength(6);
    expect(result.primaryHexagramId).toBeGreaterThanOrEqual(1);
    expect(result.primaryHexagramId).toBeLessThanOrEqual(64);
  });
});
