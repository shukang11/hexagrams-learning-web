/**
 * 极简本地学习日志。
 *
 * 一期只做一件事：把「读者在站上做了什么」记在**本机浏览器**里，并能导出成一份
 * 面向大模型可读的 .txt。没有账号、没有后端、不上报——与 AGENTS.md §1 的数据策略一致。
 *
 * 事件结构刻意做成「上报就绪」的形状（`actor_id` 预留为 `null`、每条带 `device_id`），
 * 二期若接入后端上报服务，只需要在原处加一个 sender，不必改动事件本身。
 *
 * 存储键：`hlw_learning_log`（事件数组）、`hlw_learning_device_id`（首次访问自动生成）。
 * 两个键都只用 localStorage，不碰 IndexedDB（那是起卦留档的地盘）。
 */

export const LEARNING_LOG_KEY = "hlw_learning_log";
export const DEVICE_ID_KEY = "hlw_learning_device_id";

/** 单设备最多保留的事件条数；超出后丢弃最旧的（学习日志是轻量痕迹，不是档案）。 */
export const LEARNING_LOG_LIMIT = 300;

export type LearningLogType = "page_view" | "drill_submit" | "cast_created";

export interface LearningLogEvent {
  type: LearningLogType;
  /** ISO 时刻 */
  at: string;
  /** 事件发生的页面路径（站内路径，不含域名） */
  path: string;
  /** 事件对象：题组 id / 卦序等；无对象时为 null */
  target_id: string | null;
  /** 事件细节（停留时长、答对与否等），保持可 JSON 序列化 */
  payload: Record<string, unknown>;
  /** 二期接账号后回填；一期恒为 null */
  actor_id: null;
  /** 首次访问自动生成的匿名设备标识 */
  device_id: string;
}

/** 只依赖这三个方法的存储接口，便于在测试里注入假实现。 */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/** 新事件（未填 at / device_id）。 */
export interface LearningLogInput {
  type: LearningLogType;
  path: string;
  target_id?: string | null;
  payload?: Record<string, unknown>;
}

const LOG_TYPES: readonly LearningLogType[] = ["page_view", "drill_submit", "cast_created"];

export function isLearningLogType(value: unknown): value is LearningLogType {
  return typeof value === "string" && (LOG_TYPES as readonly string[]).includes(value);
}

/**
 * 生成匿名设备标识。
 *
 * 不用 `crypto.randomUUID()`：它在非安全上下文（http 局域网预览）里可能不存在，
 * 而这里只需要「同一台浏览器稳定、跨设备不撞」的短 id，随机数足够。
 */
export function makeDeviceId(rand: () => number = Math.random): string {
  let body = "";
  while (body.length < 16) body += Math.floor(rand() * 36 ** 8).toString(36);
  return `dev-${body.slice(0, 16)}`;
}

/** 读设备标识；没有就生成并写回。存储不可用时返回临时 id（不抛错）。 */
export function ensureDeviceId(storage: StorageLike, rand: () => number = Math.random): string {
  try {
    const existing = storage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const id = makeDeviceId(rand);
    storage.setItem(DEVICE_ID_KEY, id);
    return id;
  } catch {
    return makeDeviceId(rand);
  }
}

/** 判断一条记录是不是本模块写的事件（导出/读取时对损坏数据降级）。 */
export function isLearningLogEvent(value: unknown): value is LearningLogEvent {
  if (!value || typeof value !== "object") return false;
  const e = value as Partial<LearningLogEvent>;
  return (
    isLearningLogType(e.type) &&
    typeof e.at === "string" &&
    e.at.length > 0 &&
    typeof e.path === "string" &&
    (e.target_id === null || typeof e.target_id === "string") &&
    typeof e.payload === "object" &&
    e.payload !== null &&
    (e.actor_id === null || e.actor_id === undefined) &&
    typeof e.device_id === "string" &&
    e.device_id.length > 0
  );
}

/** 读取全部事件（按写入顺序，最旧在前）。数据损坏时返回空数组，不抛错。 */
export function readLearningLog(storage: StorageLike): LearningLogEvent[] {
  try {
    const raw = storage.getItem(LEARNING_LOG_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isLearningLogEvent);
  } catch {
    return [];
  }
}

/** 截断到上限，保留最新的 `limit` 条。纯函数。 */
export function trimLearningLog(
  events: LearningLogEvent[],
  limit = LEARNING_LOG_LIMIT,
): LearningLogEvent[] {
  return events.length <= limit ? events : events.slice(events.length - limit);
}

/**
 * 追加一条事件并写回。返回写入后的完整数组（已截断）。
 *
 * `at` / `device_id` 可注入，便于测试与调用方复用同一时刻。
 */
export function appendLearningLog(
  storage: StorageLike,
  input: LearningLogInput,
  options: { at?: string; deviceId?: string; rand?: () => number } = {},
): LearningLogEvent[] {
  const deviceId = options.deviceId ?? ensureDeviceId(storage, options.rand);
  const event: LearningLogEvent = {
    type: input.type,
    at: options.at ?? new Date().toISOString(),
    path: input.path,
    target_id: input.target_id ?? null,
    payload: input.payload ?? {},
    actor_id: null,
    device_id: deviceId,
  };
  const next = trimLearningLog([...readLearningLog(storage), event]);
  try {
    storage.setItem(LEARNING_LOG_KEY, JSON.stringify(next));
  } catch {
    // 隐私模式 / 配额满：日志是附加价值，不能让它把页面交互弄坏。
  }
  return next;
}

export interface LearningLogSummary {
  total: number;
  firstAt: string | null;
  lastAt: string | null;
  byType: Record<LearningLogType, number>;
}

/** 汇总：总数、时间范围、按类型计数。纯函数。 */
export function summarizeLearningLog(events: readonly LearningLogEvent[]): LearningLogSummary {
  const byType: Record<LearningLogType, number> = {
    page_view: 0,
    drill_submit: 0,
    cast_created: 0,
  };
  let firstAt: string | null = null;
  let lastAt: string | null = null;
  for (const event of events) {
    byType[event.type] += 1;
    if (firstAt === null || event.at < firstAt) firstAt = event.at;
    if (lastAt === null || event.at > lastAt) lastAt = event.at;
  }
  return { total: events.length, firstAt, lastAt, byType };
}

const TYPE_LABEL: Record<LearningLogType, string> = {
  page_view: "页面访问",
  drill_submit: "练习提交",
  cast_created: "起卦生成",
};

function stablePayload(payload: Record<string, unknown>): string {
  const keys = Object.keys(payload).sort();
  const ordered: Record<string, unknown> = {};
  for (const key of keys) ordered[key] = payload[key];
  return JSON.stringify(ordered);
}

/**
 * 格式化为面向大模型可读的纯文本。
 *
 * 只依赖入参（不读时钟、不读存储），所以导出内容可测试、可复现。
 * 空日志也给出明确的「暂无记录」，而不是空文件——阅读者要能区分「没记」和「记丢了」。
 */
export function formatLearningLogForModel(events: readonly LearningLogEvent[]): string {
  const summary = summarizeLearningLog(events);
  const lines: string[] = [];
  lines.push("# 学习日志导出");
  lines.push("");
  lines.push("这是读者在本站（易经起卦与学习）本地浏览器里留下的学习痕迹。");
  lines.push("数据只存在于这台设备，没有账号，也没有上传到任何服务器。");
  lines.push("");
  lines.push(`- 设备标识：${events[0]?.device_id ?? "（无记录）"}`);
  lines.push("- 账号标识：本地模式（一期无账号）");
  lines.push(`- 事件数：${summary.total}`);
  lines.push(
    `- 时间范围：${summary.firstAt ?? "—"} → ${summary.lastAt ?? "—"}`,
  );
  lines.push("");
  lines.push("## 汇总");
  lines.push("");
  for (const type of LOG_TYPES) {
    lines.push(`- ${TYPE_LABEL[type]}（${type}）：${summary.byType[type]}`);
  }
  lines.push("");
  lines.push("## 事件明细");
  lines.push("");

  if (events.length === 0) {
    lines.push("（暂无记录。浏览 /wiki 或 /gua 页面、做练习、起一卦之后再来导出。）");
    lines.push("");
    return lines.join("\n");
  }

  events.forEach((event, index) => {
    lines.push(`### ${index + 1}. ${event.at} · ${TYPE_LABEL[event.type]}`);
    lines.push("");
    lines.push(`- type: ${event.type}`);
    lines.push(`- path: ${event.path}`);
    lines.push(`- target_id: ${event.target_id ?? "—"}`);
    lines.push(`- payload: ${stablePayload(event.payload)}`);
    lines.push("");
  });

  return lines.join("\n");
}

/** 导出文件名：带日期，便于读者归档多份。纯函数（时钟由调用方给）。 */
export function learningLogFileName(at: Date = new Date()): string {
  const iso = at.toISOString().slice(0, 10);
  return `hexagram-learning-log-${iso}.txt`;
}
