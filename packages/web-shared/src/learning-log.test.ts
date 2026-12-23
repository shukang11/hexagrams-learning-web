import { describe, expect, it } from "bun:test";
import {
  DEVICE_ID_KEY,
  LEARNING_LOG_KEY,
  LEARNING_LOG_LIMIT,
  appendLearningLog,
  ensureDeviceId,
  formatLearningLogForModel,
  isLearningLogEvent,
  learningLogFileName,
  makeDeviceId,
  readLearningLog,
  summarizeLearningLog,
  trimLearningLog,
  type LearningLogEvent,
  type StorageLike,
} from "./learning-log";

/** 最小内存存储：只实现本模块用到的三个方法。 */
function memoryStorage(seed: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

/** 固定随机源，保证 id 可复现。 */
function fixedRand(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length]!;
}

function event(over: Partial<LearningLogEvent> = {}): LearningLogEvent {
  return {
    type: "page_view",
    at: "2026-10-15T08:00:00.000Z",
    path: "/wiki/wuxing/",
    target_id: null,
    payload: {},
    actor_id: null,
    device_id: "dev-test",
    ...over,
  };
}

describe("学习日志：设备标识", () => {
  it("生成 dev- 前缀的稳定长度 id", () => {
    const id = makeDeviceId(fixedRand([0.42, 0.7, 0.1]));
    expect(id.startsWith("dev-")).toBe(true);
    expect(id).toHaveLength(20);
  });

  it("首次访问生成并写回；再次调用复用同一个", () => {
    const storage = memoryStorage();
    const first = ensureDeviceId(storage, fixedRand([0.42, 0.7, 0.1]));
    expect(storage.data.get(DEVICE_ID_KEY)).toBe(first);
    const second = ensureDeviceId(storage, fixedRand([0.99, 0.99, 0.99]));
    expect(second).toBe(first);
  });

  it("存储不可用时仍返回可用 id，不抛错", () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(ensureDeviceId(broken, fixedRand([0.5])).startsWith("dev-")).toBe(true);
  });
});

describe("学习日志：读写", () => {
  it("事件结构带 actor_id: null 与 device_id，并写进 localStorage 键", () => {
    const storage = memoryStorage();
    const events = appendLearningLog(
      storage,
      { type: "drill_submit", path: "/wiki/yao-wei-dangwei/", target_id: "yao-dangwei", payload: { correct: true } },
      { at: "2026-10-15T08:00:00.000Z", deviceId: "dev-fixed" },
    );
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      type: "drill_submit",
      at: "2026-10-15T08:00:00.000Z",
      path: "/wiki/yao-wei-dangwei/",
      target_id: "yao-dangwei",
      actor_id: null,
      device_id: "dev-fixed",
    });
    expect(JSON.parse(storage.data.get(LEARNING_LOG_KEY)!)).toEqual(events);
  });

  it("缺省 target_id 归一为 null，payload 归一为空对象", () => {
    const storage = memoryStorage();
    const [saved] = appendLearningLog(
      storage,
      { type: "page_view", path: "/wiki/" },
      { at: "2026-10-15T08:00:00.000Z", deviceId: "dev-fixed" },
    );
    expect(saved!.target_id).toBeNull();
    expect(saved!.payload).toEqual({});
  });

  it("多次追加保持写入顺序（最旧在前）", () => {
    const storage = memoryStorage();
    appendLearningLog(storage, { type: "page_view", path: "/wiki/" }, { at: "2026-10-15T08:00:00.000Z", deviceId: "dev-fixed" });
    appendLearningLog(storage, { type: "cast_created", path: "/result/" }, { at: "2026-10-15T08:01:00.000Z", deviceId: "dev-fixed" });
    expect(readLearningLog(storage).map((e) => e.type)).toEqual(["page_view", "cast_created"]);
  });

  it("超过上限时丢弃最旧的", () => {
    const storage = memoryStorage();
    for (let i = 0; i < LEARNING_LOG_LIMIT + 3; i += 1) {
      appendLearningLog(
        storage,
        { type: "page_view", path: `/wiki/p${i}/` },
        { at: new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString(), deviceId: "dev-fixed" },
      );
    }
    const events = readLearningLog(storage);
    expect(events).toHaveLength(LEARNING_LOG_LIMIT);
    expect(events[0]!.path).toBe("/wiki/p3/");
    expect(events.at(-1)!.path).toBe(`/wiki/p${LEARNING_LOG_LIMIT + 2}/`);
  });

  it("存储里的脏数据不炸：非法 JSON、非数组、半截记录一律降级", () => {
    expect(readLearningLog(memoryStorage({ [LEARNING_LOG_KEY]: "{oops" }))).toEqual([]);
    expect(readLearningLog(memoryStorage({ [LEARNING_LOG_KEY]: '{"a":1}' }))).toEqual([]);
    const mixed = JSON.stringify([event(), { type: "nope" }, null, { ...event({ at: "" }) }]);
    expect(readLearningLog(memoryStorage({ [LEARNING_LOG_KEY]: mixed }))).toHaveLength(1);
  });

  it("写入失败时不抛错（隐私模式 / 配额满）", () => {
    const broken: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(() =>
      appendLearningLog(broken, { type: "page_view", path: "/wiki/" }, { deviceId: "dev-fixed" }),
    ).not.toThrow();
  });

  it("trimLearningLog 是纯函数，不修改入参", () => {
    const events = [event({ at: "a" }), event({ at: "b" })];
    expect(trimLearningLog(events, 1)).toEqual([events[1]!]);
    expect(events).toHaveLength(2);
  });
});

describe("学习日志：校验与汇总", () => {
  it("isLearningLogEvent 认本模块结构、拒绝缺字段", () => {
    expect(isLearningLogEvent(event())).toBe(true);
    expect(isLearningLogEvent({ ...event(), type: "other" })).toBe(false);
    expect(isLearningLogEvent({ ...event(), device_id: "" })).toBe(false);
    expect(isLearningLogEvent(null)).toBe(false);
  });

  it("汇总给出总数、时间范围与分类型计数", () => {
    const summary = summarizeLearningLog([
      event({ at: "2026-10-15T08:02:00.000Z", type: "cast_created" }),
      event({ at: "2026-10-15T08:00:00.000Z", type: "page_view" }),
      event({ at: "2026-10-15T08:01:00.000Z", type: "drill_submit" }),
    ]);
    expect(summary.total).toBe(3);
    expect(summary.firstAt).toBe("2026-10-15T08:00:00.000Z");
    expect(summary.lastAt).toBe("2026-10-15T08:02:00.000Z");
    expect(summary.byType).toEqual({ page_view: 1, drill_submit: 1, cast_created: 1 });
  });

  it("空日志汇总不崩", () => {
    expect(summarizeLearningLog([])).toEqual({
      total: 0,
      firstAt: null,
      lastAt: null,
      byType: { page_view: 0, drill_submit: 0, cast_created: 0 },
    });
  });
});

describe("学习日志：导出文本", () => {
  it("空日志也给出可读说明，而不是空文件", () => {
    const text = formatLearningLogForModel([]);
    expect(text).toContain("# 学习日志导出");
    expect(text).toContain("- 事件数：0");
    expect(text).toContain("暂无记录");
  });

  it("导出内容包含设备、汇总、逐条事件与 payload，且可复现", () => {
    const events = [
      event({ type: "page_view", payload: { durationMs: 4200 } }),
      event({
        type: "drill_submit",
        path: "/wiki/yao-wei-dangwei/",
        target_id: "yao-dangwei",
        payload: { correct: 4, total: 6 },
        at: "2026-10-15T08:01:00.000Z",
      }),
    ];
    const text = formatLearningLogForModel(events);
    expect(text).toContain("dev-test");
    expect(text).toContain("（page_view）：1");
    expect(text).toContain("（drill_submit）：1");
    expect(text).toContain("### 1. 2026-10-15T08:00:00.000Z · 页面访问");
    expect(text).toContain("- target_id: yao-dangwei");
    // payload 键排序，保证同一份数据每次导出逐字节一致
    expect(text).toContain('{"durationMs":4200}');
    expect(text).toContain('{"correct":4,"total":6}');
    expect(formatLearningLogForModel(events)).toBe(text);
  });

  it("导出文件名带日期", () => {
    expect(learningLogFileName(new Date("2026-10-15T12:00:00.000Z"))).toBe(
      "hexagram-learning-log-2026-10-15.txt",
    );
  });
});
