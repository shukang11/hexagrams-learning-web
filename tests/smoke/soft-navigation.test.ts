/**
 * 核心链路冒烟：在真实浏览器里跑一次「静态产物 + 客户端激活 + 软导航」。
 *
 * 为什么必须有这一层：
 *   仓库现有 270 个测试与 next build 全部为绿时，历史上仍然发生过两次线上事故
 *   （32aad3d：软导航后交互全部失效；12babcc：/start 整页脚本死亡）。当时的门禁
 *   看不见这类故障，因为它们只读源码与产物文本，从不执行页面。
 *
 * 覆盖两条通路，缺一即为真空绿灯（已反向验证）：
 *   A 首屏直开：直接访问卦详 URL（分享链接、搜索引擎、刷新页面走的路径）
 *   B 软导航：首页 → 64卦速查 → 卦详（站内点击走的路径）
 *   ——只测 B 时，把 out/gua/<slug>/index.html 的脚本改坏仍然全绿，因为软导航
 *      是由 RSC 载荷重新渲染的，根本不读那个静态文件。
 *
 * 运行：bun run verify:smoke
 *   （默认 bun test 不会收集它：根 test 脚本只扫 apps/web packages scripts apps/cli）
 */

import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { join } from "node:path";
import {
  connectCdp,
  findFreePort,
  launchBrowser,
  resolveBrowser,
  startStaticServer,
  type CdpSession,
  type SmokeBrowser,
  type StaticServer
} from "./cdp";

const OUT_DIR = join(import.meta.dir, "..", "..", "apps", "web", "out");
const ENABLED = process.env.HLW_SMOKE === "1";

const TAB_SELECTOR = "#btn-tab-yaoci";
const TAB_ACTIVE =
  "document.getElementById('btn-tab-yaoci')?.getAttribute('aria-selected') === 'true'" +
  " && document.getElementById('tab-yaoci')?.hidden === false";

let server: StaticServer;
let browser: SmokeBrowser;
let cdp: CdpSession;
let child: ReturnType<typeof launchBrowser>;
let detailSlug = "";
let base = "";

/** 统一的失败文案：说清"哪个用户行为坏了"、怎么复现、从哪儿查 */
function 失败说明(行为: string, 复现: string[], 含义: string, 排查: string[]): string {
  return [
    "",
    `❌ 核心链路坏了：${行为}`,
    "",
    "  复现：",
    ...复现.map((line, i) => `    ${i + 1}. ${line}`),
    "",
    `  含义：${含义}`,
    "",
    "  排查起点：",
    ...排查.map((line) => `    · ${line}`)
  ].join("\n");
}

describe.skipIf(!ENABLED)("核心链路冒烟（真实浏览器 · bun run verify:smoke）", () => {
  beforeAll(async () => {
    browser = resolveBrowser();
    server = startStaticServer(OUT_DIR);
    base = server.origin;

    const debugPort = await findFreePort();
    child = launchBrowser(browser.exe, debugPort);
    cdp = await connectCdp(debugPort);

    console.log(`  浏览器：${browser.label}`);
    console.log(`  静态服务：${base}（out/ 忠实模拟 Cloudflare Pages 目录式路由）`);
  });

  afterAll(() => {
    cdp?.close();
    try {
      child?.kill();
    } catch {
      /* 已退出 */
    }
    server?.stop();
  });

  it("A 首屏直开卦详页后，维度 Tab 可切换", async () => {
    // 先直开 /gua/ 拿一个真实 slug，避免把 slug 写死
    await cdp.send("Page.navigate", { url: `${base}/gua/` });
    await cdp.waitFor("/gua/ 首屏就绪", "document.readyState === 'complete'");

    detailSlug = await cdp.evalJs<string>(
      "[...document.querySelectorAll('a[href^=\"/gua/\"]')]" +
        ".map(a => a.getAttribute('href')).filter(h => h !== '/gua/')[0]"
    );
    expect(detailSlug, "在 /gua/ 页找不到任何卦详链接，卦索引本身可能没渲染").toBeTruthy();

    await cdp.send("Page.navigate", { url: `${base}${detailSlug}` });
    await cdp.waitFor("卦详页首屏就绪", "document.readyState === 'complete'");
    await cdp.waitFor("维度 Tab 出现", `!!document.querySelector('${TAB_SELECTOR}')`);

    const ok = await cdp.clickUntil(TAB_SELECTOR, TAB_ACTIVE);

    expect(
      ok,
      失败说明(
        `直接打开 ${detailSlug} 后，「六爻辞传与当代决策」标签点不动`,
        [`访问 ${base}${detailSlug}`, "点击「六爻辞传与当代决策」", "面板没有切换（aria-selected 未变化）"],
        "该页静态 HTML 交付正常，但客户端脚本没有接管页面——与 commit 12babcc「/start 整页脚本死亡」同一形态，当时 build 与全部单测都是绿的",
        [
          "看本文件 D 组断言：该页引用的 JS 是否 404",
          "检查 apps/web/out/_next/static/ 是否完整（构建被中断会留下空目录）",
          "检查该页 HTML 里的 <script src> 前缀是否与 next.config 的 basePath 一致"
        ]
      )
    ).toBe(true);
  }, 30_000);

  it("B 软导航链路（首页 → 64卦速查 → 卦详）存活，且 Tab 仍可切换", async () => {
    // 用 window 上的标记判断是不是软导航：整页刷新会清掉它
    await cdp.send("Page.navigate", { url: `${base}/` });
    await cdp.waitFor("首页就绪", "document.readyState === 'complete'");
    await cdp.waitFor(
      "顶栏全局导航出现",
      "!!document.querySelector('header.app-navbar nav[aria-label=\"全局导航\"] a')"
    );

    await cdp.evalJs("window.__hlwMarker = 'alive'");
    await cdp.evalJs("document.querySelector('header.app-navbar a[href=\"/gua/\"]').click()");
    await cdp.waitFor("软导航到 /gua/", "location.pathname === '/gua/'");
    const marker1 = await cdp.evalJs<string | undefined>("window.__hlwMarker");

    expect(
      marker1 === "alive",
      失败说明(
        "首页点击顶栏「64卦速查」发生了整页刷新，而不是软导航",
        ["访问 /", "点击顶栏「64卦速查」"],
        "客户端路由没有接管，每次站内点击都会重新加载整页；这会连带让所有交互承载状态丢失",
        ["检查 next.config 的 output/trailingSlash 与前缀配置", "看 D 组断言里是否有 .txt（RSC 载荷）404"]
      )
    ).toBe(true);

    const 卦卡数 = await cdp.evalJs<number>(
      "[...document.querySelectorAll('a[href^=\"/gua/\"]')].filter(a => a.getAttribute('href') !== '/gua/').length"
    );
    expect(卦卡数, `/gua/ 页只渲染出 ${卦卡数} 个卦详链接，卦索引数据可能没加载`).toBeGreaterThanOrEqual(10);

    await cdp.evalJs("window.__hlwMarker = 'alive2'");
    await cdp.evalJs(`document.querySelector('a[href="${detailSlug}"]').click()`);
    await cdp.waitFor(`软导航进入 ${detailSlug}`, `location.pathname === '${detailSlug}'`);
    const marker2 = await cdp.evalJs<string | undefined>("window.__hlwMarker");
    const tabOk = await cdp.clickUntil(TAB_SELECTOR, TAB_ACTIVE);

    expect(
      marker2 === "alive2" && tabOk,
      失败说明(
        "软导航链路断了，" + (marker2 !== "alive2" ? "第二步点击发生了整页刷新" : "第二次进入卦详页后 Tab 点不动"),
        [
          "访问 /",
          "点击顶栏「64卦速查」",
          `点击任一卦卡进入 ${detailSlug}`,
          "点击「六爻辞传与当代决策」"
        ],
        "与 commit 32aad3d「软导航后交互全部失效」同一形态：页面换了但事件没有重新绑定。当时 build 与全部单测都是绿的",
        [
          "检查相关客户端组件是否在路由变化后重新挂载（useEffect 依赖是否漏了 pathname）",
          "检查是否有旧式 getElementById + 一次性绑定的写法残留",
          "看 D 组断言里是否有 .txt（RSC 载荷）404"
        ]
      )
    ).toBe(true);
  }, 30_000);

  it("C 浏览器后退后，页面交互仍然存活", async () => {
    await cdp.evalJs("history.back()");
    await cdp.waitFor("后退回 /gua/", "location.pathname === '/gua/'");

    const 可点击 = await cdp.evalJs<boolean>(
      "(() => {" +
        "  const a = [...document.querySelectorAll('a[href^=\"/gua/\"]')].filter(x => x.getAttribute('href') !== '/gua/')[0];" +
        "  if (!a) return false;" +
        "  a.click(); return true;" +
        "})()"
    );
    expect(
      可点击,
      失败说明(
        "从卦详页后退回 /gua/ 后，卦卡点不动了",
        ["进入某一卦详页", "浏览器后退", "再点任一卦卡"],
        "浏览器历史回退后页面没有恢复交互，用户会卡在看起来正常但点不动的页面上",
        ["检查是否有依赖 popstate / 初次挂载的初始化逻辑", "检查路由变化后的清理函数是否误杀了后续监听"]
      )
    ).toBe(true);

    await cdp.waitFor("后退后仍能进入卦详", "location.pathname.startsWith('/gua/') && location.pathname !== '/gua/'");
  }, 30_000);

  it("D 整条链路没有 4xx/5xx 资源", async () => {
    const 响应错误 = cdp.httpErrors();
    const 服务器404 = server.notFound;
    const 全部 = [...响应错误, ...服务器404.map((p) => `404(静态服务) ${p}`)];

    expect(
      全部.length,
      `值得注意：核心链路能跑通，但有资源请求失败。这类缺口常常下一次就变成真故障：\n` +
        全部
           .slice(0, 12)
           .map((line) => `    · ${line}`)
           .join("\n") +
        "\n  常见原因：JS/CSS chunk 改名后引用未更新、RSC 载荷（.txt）缺失、public 资源漏复制"
    ).toBe(0);
  }, 30_000);
});
