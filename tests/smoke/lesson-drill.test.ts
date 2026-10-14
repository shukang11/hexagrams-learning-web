/**
 * 核心链路冒烟 · 答题组件：在真实浏览器里把第一个 drill 从头到尾点一遍。
 *
 * 为什么单独一层、而且必须有：
 *   本站的答题组件（爻位标定）是**客户端组件**。水合失败时，服务端直出的 HTML
 *   依然完整——题板、六行爻卡、按钮全都在，文字一个不少。于是：
 *     · 全部单测绿（它们只看源码与数据）
 *     · next build 绿（静态 HTML 生成成功）
 *     · 甚至新增的「题组 id ↔ 注册表对账」门禁也绿（那只查引用，不执行页面）
 *   用户点下去却什么都不动。这与本仓库两次线上事故（32aad3d 软导航后交互全失效、
 *   12babcc /start 整页脚本死亡）是同一形态。**不执行页面就看不见。**
 *
 * 覆盖的判据（缺一即为真空绿灯）：
 *   1. 六行爻卡真的渲染出来（结构）
 *   2. 点一行出现 `is-selected`、再点取消（状态是活的，不是死的 HTML）
 *   3. 六爻全标后「对答案」给出六行逐位判定 + 六条依据 + 计分（core 现算结果真的到了页面）
 *   4. 「换一卦」清空标记与判定，题板仍是六行（题面换得了、状态干净）
 *
 * 运行：bun run verify:smoke（默认 bun test 不收集它）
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

/** 第一个 drill 所在的正文页。换页时这里要跟着改（门禁不会替你发现）。 */
const DRILL_PAGE = "/wiki/yao-wei-dangwei/";
const ROW = ".sa-yaopin-row";
const JUDGED = `${ROW}.is-correct, ${ROW}.is-wrong`;

let server: StaticServer;
let browser: SmokeBrowser;
let cdp: CdpSession;
let child: ReturnType<typeof launchBrowser>;
let base = "";

function 失败说明(行为: string, 复现: string[], 含义: string, 排查: string[]): string {
  return [
    "",
    `❌ 答题组件坏了：${行为}`,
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

describe.skipIf(!ENABLED)("答题组件冒烟（真实浏览器 · 爻位标定）", () => {
  beforeAll(async () => {
    browser = resolveBrowser();
    server = startStaticServer(OUT_DIR);
    base = server.origin;

    const debugPort = await findFreePort();
    child = launchBrowser(browser.exe, debugPort);
    cdp = await connectCdp(debugPort);

    console.log(`  浏览器：${browser.label}`);
    console.log(`  静态服务：${base}`);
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

  it("打开练习页，六行爻卡渲染出来", async () => {
    await cdp.send("Page.navigate", { url: `${base}${DRILL_PAGE}` });
    await cdp.waitFor("练习页首屏就绪", "document.readyState === 'complete'");
    await cdp.waitFor(`题板出现六行`, `document.querySelectorAll('${ROW}').length === 6`);

    const 行数 = await cdp.evalJs<number>(`document.querySelectorAll('${ROW}').length`);
    expect(行数, `${DRILL_PAGE} 的题板没有六行爻卡，行数=${行数}`).toBe(6);
  }, 30_000);

  it("点一行能标定、再点能取消（客户端组件真的接管了页面）", async () => {
    const 初始选中 = await cdp.evalJs<number>(`document.querySelectorAll('${ROW}.is-selected').length`);

    await cdp.evalJs(`document.querySelectorAll('${ROW}')[0].click()`);
    let 选中 = -1;
    try {
      await cdp.waitFor("第一行被标定", `document.querySelectorAll('${ROW}.is-selected').length === 1`);
      选中 = 1;
    } catch {
      /* 下面统一报错 */
    }

    expect(
      选中 === 1,
      失败说明(
        "点第一行爻卡没有任何反应",
        [`访问 ${base}${DRILL_PAGE}`, "点击题板第一行", "该行没有出现 is-selected"],
        "服务端直出的 HTML 完好（题板与文字都在），但客户端组件没有接管页面——" +
          "与本仓库 12babcc「/start 整页脚本死亡」同一形态：当时 build 与全部单测都是绿的，" +
          "因为静态 HTML 里什么都有，只是点不动",
        [
          "看本文件最后一组断言：该页的 JS 资源是否 404",
          "检查 apps/web/src/components/wiki/mdx-components.tsx 是否登记了该组件（未登记时 MDX 会编译失败，登记错名字则渲染为空）",
          "检查组件是否漏了 \"use client\"（服务端组件不能带 useState/onClick）"
        ]
      )
    ).toBe(true);

    await cdp.evalJs(`document.querySelectorAll('${ROW}')[0].click()`);
    await cdp.waitFor("再点一次取消标定", `document.querySelectorAll('${ROW}.is-selected').length === 0`);

    expect(初始选中, "首屏直出时不应有已标定的行（初始状态被写进了 HTML？）").toBe(0);
  }, 30_000);

  it("六爻全标后「对答案」，逐位判定、依据与计分都到位", async () => {
    await cdp.evalJs(`[...document.querySelectorAll('${ROW}')].forEach(r => r.click())`);
    await cdp.waitFor("六爻全部标定", `document.querySelectorAll('${ROW}.is-selected').length === 6`);

    await cdp.evalJs(
      `[...document.querySelectorAll('.sa-drill-btn')].find(b => b.textContent.includes('对答案')).click()`
    );
    await cdp.waitFor("判卷结果落到页面上", `document.querySelectorAll('${JUDGED}').length === 6`);

    const 依据条数 = await cdp.evalJs<number>(`document.querySelectorAll('.sa-drill-reason').length`);
    const 摘要 = await cdp.evalJs<string>(`document.querySelector('.sa-drill-summary').textContent`);
    const 首条依据 = await cdp.evalJs<string>(`document.querySelector('.sa-drill-reason').textContent`);

    expect(
      依据条数 === 6 && /6 爻标对 \d+ 爻/.test(摘要) && /(阳|阴)位/.test(首条依据),
      失败说明(
        "点了「对答案」但没有拿到完整的逐位判定与依据",
        [`访问 ${base}${DRILL_PAGE}`, "把六行全部标为当位", "点「对答案」"],
        "答案是由 packages/core 的题组注册表现算的。这里坏掉意味着「练习的答案来自 core」" +
          "这条约定在实际页面上没生效——要么判定没跑，要么结果没渲染出来",
        [
          `依据条数=${依据条数}（应为 6）`,
          `计分文案=${JSON.stringify(摘要)}（应形如「6 爻标对 N 爻」）`,
          `首条依据=${JSON.stringify(首条依据)}（应含「阳位」或「阴位」）`,
          "检查 packages/core/src/drills.ts 的 check() 是否返回逐位结果",
          "检查组件是否把 verdict 映射到了 .is-correct / .is-wrong"
        ]
      )
    ).toBe(true);
  }, 30_000);

  it("依据列表与题板同宽对齐（防 `.doc-body` 里的元素规则覆盖组件样式）", async () => {
    // 失败形态：`.doc-body ol`（类+元素，0-1-1）会压过裸类名（0-1-0）的 max-width / margin，
    // 依据列表变成 78ch 宽、左对齐，比 440px 居中的题板宽出一大截——**文字轮与模型轮都看不见**，
    // 只有量一次几何才现形。首写时就踩过一次。
    const 几何 = await cdp.evalJs<{ boardW: number; reasonsW: number; boardX: number; reasonsX: number }>(
      `(() => {
         const b = document.querySelector('.sa-yaopin-board').getBoundingClientRect();
         const r = document.querySelector('.sa-drill-reasons').getBoundingClientRect();
         return { boardW: Math.round(b.width), reasonsW: Math.round(r.width),
                  boardX: Math.round(b.x), reasonsX: Math.round(r.x) };
       })()`
    );

    expect(
      Math.abs(几何.boardW - 几何.reasonsW) <= 2 && Math.abs(几何.boardX - 几何.reasonsX) <= 2,
      失败说明(
        "依据列表与题板没有对齐",
        [`访问 ${base}${DRILL_PAGE}`, "六爻全标", "点「对答案」", "量题板与依据列表的几何"],
        "组件样式的选择器优先级不够，被 `.doc-body p / ol / ul` 一类规则静默覆盖。" +
          "文字上完全看不出，页面看着像“只差一点”而不是“坏了”",
        [
          `题板 width=${几何.boardW} x=${几何.boardX}`,
          `依据 width=${几何.reasonsW} x=${几何.reasonsX}`,
          "把组件内元素的选择器限定在组件命名空间内（如 `.sa-drill .sa-drill-reasons`）以提高优先级"
        ]
      )
    ).toBe(true);
  }, 30_000);

  it("「换一卦」清空标记与判定，题板仍是六行", async () => {
    await cdp.evalJs(
      `[...document.querySelectorAll('.sa-drill-btn')].find(b => b.textContent.includes('换一卦')).click()`
    );

    const 已清空 = await cdp
      .waitFor(
        "换卦后回到未标状态",
        `document.querySelectorAll('${ROW}').length === 6` +
          ` && document.querySelectorAll('${ROW}.is-selected').length === 0` +
          ` && document.querySelectorAll('${JUDGED}').length === 0`
      )
      .then(() => true)
      .catch(() => false);

    expect(
      已清空,
      失败说明(
        "「换一卦」之后页面上还留着上一题的标记或判定",
        [`访问 ${base}${DRILL_PAGE}`, "对完答案", "点「换一卦」"],
        "换题不重置状态，读者会把上一题的标记当成这一题的答案；练习的可信度直接没了",
        [
          "检查 next() 是否同时重置了 item / marked / verdict 三份状态",
          "检查判定结果的渲染条件是否挂在 verdict 上"
        ]
      )
    ).toBe(true);
  }, 30_000);

  it("整页没有 4xx/5xx 资源", () => {
    const 全部 = [...cdp.httpErrors(), ...server.notFound.map((p) => `404(静态服务) ${p}`)];
    expect(
      全部.length,
      "练习页能点动，但有资源请求失败。这类缺口常常下一次就变成真故障：\n" +
        全部
           .slice(0, 12)
           .map((line) => `    · ${line}`)
           .join("\n")
    ).toBe(0);
  });
});
