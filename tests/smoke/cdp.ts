/**
 * 核心链路冒烟的引擎：静态服务器 + 裸 CDP 客户端。
 *
 * 为什么不用 Playwright：
 *   在 Windows（Chrome/Edge 151）与 macOS（Edge）上实测，playwright-core 1.64.1 的
 *   `launch()` 与 `connectOverCDP()` 均超时（卡在 CDP 握手），而浏览器调试端口的
 *   裸 WebSocket 连接 0.0 秒即可连通。底层链路是好的，坏的是 Playwright 这一层。
 *   因此这里直接说 CDP 协议，不引入浏览器驱动依赖。
 *
 * 定位与边界：
 *   本文件只提供"起浏览器 + 开静态服务 + 说话 CDP"的能力，不含任何业务断言。
 *   业务断言写在守护测试里：tests/smoke/soft-navigation.test.ts
 */

import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { tmpdir } from "node:os";

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/* ------------------------------------------------------------------ */
/* 浏览器解析                                                          */
/* ------------------------------------------------------------------ */

export type SmokeBrowser = { exe: string; label: string };

/** 在缓存目录里按文件名找可执行浏览器（深度有限，避免扫进整棵树）。 */
function findBrowserExecutable(dir: string, names: string[], depth = 0): string | null {
  if (depth > 4) return null;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findBrowserExecutable(path, names, depth + 1);
      if (hit) return hit;
    } else if (names.includes(entry.name)) {
      return path;
    }
  }
  return null;
}

/** ms-playwright 的缓存根目录：Windows / macOS / Linux 各一处。 */
function playwrightCacheRoots(): string[] {
  const roots: string[] = [];
  if (process.env.LOCALAPPDATA) roots.push(join(process.env.LOCALAPPDATA, "ms-playwright"));
  if (process.env.HOME) {
    roots.push(join(process.env.HOME, "Library/caches/ms-playwright"));
    roots.push(join(process.env.HOME, ".cache/ms-playwright"));
  }
  return roots;
}

/**
 * 从 ms-playwright 缓存里挑出优先级最高的一份 chromium 构建。
 *
 * 按**可执行文件名**递归查找，而不是拼死各平台的目录结构：headless-shell 的目录名
 * 随平台/架构变化（`chrome-headless-shell-win64` / `...-mac-arm64` / `...-linux64`），
 * 版本号也会变。拼路径的写法换一台机器就找不到浏览器，而这属于「门禁静默跳过」的前兆。
 */
function fromPlaywrightCache(): SmokeBrowser | null {
  for (const root of playwrightCacheRoots()) {
    if (!existsSync(root)) continue;
    // 优先 headless-shell（专为无头自动化构建，无品牌页、无首启向导）；再退到完整 chromium。
    const exe =
      findBrowserExecutable(root, ["chrome-headless-shell"]) ??
      findBrowserExecutable(root, ["chrome", "Chromium", "Google Chrome"]);
    if (exe) return { exe, label: `ms-playwright/${exe.split(/[\\/]/).slice(-2, -1)[0] ?? "cache"}` };
  }
  return null;
}

/**
 * 按优先级找可用的浏览器：显式覆盖 → Playwright 缓存 → 系统 Edge → 系统 Chrome。
 * 找不到就抛错（不静默跳过——静默跳过的门禁等于没有门禁）。
 *
 * 系统路径覆盖 Windows / macOS / Linux：本仓库的编写与验证分别在 Windows 与 macOS 上做过，
 * 只认一套路径会让另一套机器上的 `bun run verify` 直接红在「找不到浏览器」，
 * 而那是环境问题、不是代码问题，最容易让人开始无视红灯。
 */
export function resolveBrowser(): SmokeBrowser {
  const override = process.env.HLW_SMOKE_BROWSER;
  if (override) {
    if (!existsSync(override)) throw new Error(`HLW_SMOKE_BROWSER 指向的文件不存在：${override}`);
    return { exe: override, label: "HLW_SMOKE_BROWSER" };
  }

  const cached = fromPlaywrightCache();
  if (cached) return cached;

  const system: Array<[string, string]> = [
    ["系统 Edge", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"],
    ["系统 Edge", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"],
    ["系统 Chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe"],
    ["系统 Chrome", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"],
    ["系统 Chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
    ["系统 Edge", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"],
    ["系统 Chromium", "/Applications/Chromium.app/Contents/MacOS/Chromium"],
    ["系统 Chrome", "/usr/bin/google-chrome"],
    ["系统 Chromium", "/usr/bin/chromium"],
    ["系统 Chromium", "/usr/bin/chromium-browser"],
    ["系统 Edge", "/usr/bin/microsoft-edge"]
  ];
  for (const [label, exe] of system) if (existsSync(exe)) return { exe, label };

  throw new Error(
    "找不到任何可用浏览器，核心链路冒烟无法运行。\n" +
      "  任选其一：\n" +
      "    · 装一个浏览器（Edge / Chrome / Chromium 任一即可）\n" +
      "    · bunx playwright install chromium（只取浏览器，本项目不依赖 playwright 包）\n" +
      "    · 设 HLW_SMOKE_BROWSER=<浏览器可执行文件的绝对路径>"
  );
}

/* ------------------------------------------------------------------ */
/* 端口                                                                */
/* ------------------------------------------------------------------ */

/** 借 Bun 的 port:0 让系统分配一个空闲端口，避免固定端口被占用导致假红 */
export async function findFreePort(): Promise<number> {
  const probe = Bun.serve({ port: 0, fetch: () => new Response("") });
  const port = probe.port;
  probe.stop(true);
  return port;
}

/* ------------------------------------------------------------------ */
/* 静态服务器：忠实模拟 Cloudflare Pages 的目录式路由                  */
/* ------------------------------------------------------------------ */

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2"
};

export type StaticServer = { origin: string; notFound: string[]; stop: () => void };

export function startStaticServer(outDir: string): StaticServer {
  if (!existsSync(outDir)) {
    throw new Error(`构建产物不存在：${outDir}\n  先跑：bun run --cwd apps/web build`);
  }
  const notFound: string[] = [];
  const server = Bun.serve({
    port: 0,
    fetch(req) {
      const pathname = decodeURIComponent(new URL(req.url).pathname);
      const candidates: string[] = [];
      if (pathname.endsWith("/")) {
        candidates.push(join(outDir, pathname, "index.html"));
      } else {
        candidates.push(join(outDir, pathname));
        if (!extname(pathname)) {
          // 与 Cloudflare Pages 一致：/gua/01-qian 也解析到 /gua/01-qian/index.html
          candidates.push(join(outDir, pathname, "index.html"));
          candidates.push(join(outDir, pathname + ".html"));
        }
      }
      for (const candidate of candidates) {
        try {
          if (statSync(candidate).isFile()) {
            return new Response(readFileSync(candidate), {
              headers: { "content-type": MIME[extname(candidate)] ?? "application/octet-stream" }
            });
          }
        } catch {
          /* 试下一个候选 */
        }
      }
      notFound.push(pathname);
      return new Response("404", { status: 404 });
    }
  });
  return { origin: `http://127.0.0.1:${server.port}`, notFound, stop: () => server.stop(true) };
}

/* ------------------------------------------------------------------ */
/* 浏览器进程                                                          */
/* ------------------------------------------------------------------ */

export function launchBrowser(exe: string, debugPort: number): ChildProcess {
  const profile = mkdtempSync(join(tmpdir(), "hlw-smoke-profile-"));
  const proc = spawn(
    exe,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--no-proxy-server",
      "--no-sandbox",
      "--disable-extensions",
      `--user-data-dir=${profile}`,
      `--remote-debugging-port=${debugPort}`,
      "about:blank"
    ],
    { stdio: "ignore" }
  );
  proc.on("exit", () => {
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      /* 清理失败不影响结论 */
    }
  });
  return proc;
}

/* ------------------------------------------------------------------ */
/* CDP 客户端                                                          */
/* ------------------------------------------------------------------ */

export type CdpSession = {
  /** 原样发一条 CDP 命令 */
  send: (method: string, params?: Record<string, unknown>) => Promise<any>;
  /** 在页面里求值，返回 JS 值 */
  evalJs: <T = unknown>(expression: string) => Promise<T>;
  /** 轮询直到表达式为真，超时抛错 */
  waitFor: (描述: string, expression: string, timeoutMs?: number) => Promise<void>;
  /**
   * 反复点击直到条件成立。用于吸收"客户端激活晚于首屏 HTML"的时序，
   * 同时不会把"处理器真的死了"放过去：预算耗尽仍然返回 false。
   */
  clickUntil: (selector: string, condition: string, budgetMs?: number) => Promise<boolean>;
  /** 本次会话里所有 >=400 的响应（状态 + URL） */
  httpErrors: () => string[];
  close: () => void;
};

export async function connectCdp(debugPort: number): Promise<CdpSession> {
  // 等调试端口就绪并拿到 page target
  let target: { webSocketDebuggerUrl: string } | undefined;
  for (let i = 0; i < 80 && !target; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (res.ok) {
        const list = (await res.json()) as Array<{ type: string; webSocketDebuggerUrl: string }>;
        target = list.find((t) => t.type === "page");
      }
    } catch {
      /* 还没起来 */
    }
    if (!target) await sleep(250);
  }
  if (!target) throw new Error(`浏览器调试端口 ${debugPort} 未就绪（等不到 page target）`);

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise<void>((resolve, reject) => {
    ws.onopen = () => resolve();
    ws.onerror = () => reject(new Error("CDP WebSocket 连不上浏览器调试端口"));
  });

  let seq = 0;
  const pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();
  const responses: string[] = [];

  ws.onmessage = (event: MessageEvent) => {
    const msg = JSON.parse(String(event.data));
    if (msg.id && pending.has(msg.id)) {
      const slot = pending.get(msg.id)!;
      pending.delete(msg.id);
      msg.error ? slot.reject(new Error(msg.error.message)) : slot.resolve(msg.result);
    } else if (msg.method === "Network.responseReceived") {
      const r = msg.params.response;
      if (r.status >= 400) responses.push(`${r.status} ${r.url}`);
    }
  };

  const send = (method: string, params: Record<string, unknown> = {}) => {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise<any>((resolve, reject) => {
      pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          reject(new Error(`CDP 命令超时：${method}`));
        }
      }, 20000);
    });
  };

  const evalJs = async <T = unknown>(expression: string): Promise<T> => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      throw new Error(`页面里抛错：${expression}\n  ${r.exceptionDetails.exception?.description ?? ""}`);
    }
    return r.result.value as T;
  };

  const waitFor = async (描述: string, expression: string, timeoutMs = 15000) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        if (await evalJs<boolean>(expression)) return;
      } catch {
        /* 页面可能正在导航，重试 */
      }
      await sleep(150);
    }
    throw new Error(`等待超时：${描述}\n  条件：${expression}`);
  };

  const clickUntil = async (selector: string, condition: string, budgetMs = 8000) => {
    const deadline = Date.now() + budgetMs;
    while (Date.now() < deadline) {
      try {
        await evalJs(`document.querySelector(${JSON.stringify(selector)})?.click()`);
      } catch {
        /* 点击失败下一轮重试 */
      }
      const slice = Date.now() + 700;
      while (Date.now() < slice) {
        try {
          if (await evalJs<boolean>(condition)) return true;
        } catch {
          /* 继续轮询 */
        }
        await sleep(120);
      }
    }
    return false;
  };

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");

  return {
    send,
    evalJs,
    waitFor,
    clickUntil,
    httpErrors: () => [...responses],
    close: () => {
      try {
        ws.close();
      } catch {
        /* 已关闭 */
      }
    }
  };
}
