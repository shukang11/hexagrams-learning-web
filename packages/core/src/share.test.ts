import { describe, expect, test } from "bun:test";
import { decodeShare, encodeShare } from "./share";

describe("share encoding", () => {
  test("roundtrips payload", () => {
    const encoded = encodeShare({ h: 1, m: [2, 5], src: "random" });
    const decoded = decodeShare(new URLSearchParams(encoded));
    expect(decoded).toEqual({ h: 1, m: [2, 5], src: "random" });
  });

  test("rejects malformed params", () => {
    const bad = decodeShare(new URLSearchParams("h=0&m=1,7&src=oops"));
    expect(bad).toBeNull();
  });
});
