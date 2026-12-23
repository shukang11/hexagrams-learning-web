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
 * 二期扩展（同一层，不新建一套）：
 *   · `zhong-zheng` 走「逐爻中/正两态」壳；
 *   · `stem-yin-yang-wuxing` 等枚举题组走「选项 + 判卷」壳；
 *   · `najia` / `liu-qin` / `liu-shen` 走「逐爻下拉」壳；
 *   · `cheng-cheng-bi-ying` 走「十五对标签」壳。
 * 各类壳的理由与首版相同：静态 HTML 里有题板、有文字，客户端水合失败时**看起来是好的**。
 * 只有真的点下去、真的判一次卷，才能区分「页面出来了」和「组件活着」。
 * 四组题组还要各留一条「本地学习日志真的写了一条 drill_submit」——那是「统一埋点」
 * 唯一可见的证据（日志模块失败时静默降级，所以它不会把页面弄红）。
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
/** 另两个壳的落点页（换页时同样要跟着改）。 */
const PAIR_DRILL_PAGE = "/wiki/zhong-zheng/";
const CHOICE_DRILL_PAGE = "/wiki/ganzhi/";
/** 二期四组题组各自的落点页。 */
const RELATION_DRILL_PAGE = "/wiki/cheng-cheng-bi-ying/";
const LINE_CHOICE_DRILL_PAGE = "/wiki/liu-qin-shen/";
const NAJIA_DRILL_PAGE = "/wiki/na-jia/";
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

  it("中正题组：逐爻「中 / 正」两态可标，判卷给出六行依据", async () => {
    await cdp.send("Page.navigate", { url: `${base}${PAIR_DRILL_PAGE}` });
    await cdp.waitFor("中正题板就绪", `document.querySelectorAll('.sa-drill-pair-row').length === 6`);

    await cdp.evalJs(`document.querySelector('.sa-drill-pair-row .sa-drill-toggle').click()`);
    await cdp.waitFor("开关被按下", `document.querySelectorAll('.sa-drill-toggle.is-on').length === 1`);

    await cdp.evalJs(
      `[...document.querySelectorAll('.sa-drill-btn')].find(b => b.textContent.includes('对答案')).click()`
    );
    await cdp.waitFor(
      "逐行判定落到页面",
      `document.querySelectorAll('.sa-drill-pair-row.is-correct, .sa-drill-pair-row.is-wrong').length === 6`
    );

    const 依据 = await cdp.evalJs<number>(`document.querySelectorAll('.sa-drill-reason').length`);
    const 摘要 = await cdp.evalJs<string>(`document.querySelector('.sa-drill-summary').textContent`);
    expect(
      依据 === 6 && /6 爻标对 \d+ 爻/.test(摘要),
      失败说明(
        "中正题组点了「对答案」却没有完整的逐爻判定",
        [`访问 ${base}${PAIR_DRILL_PAGE}`, "点亮第一爻的「中」", "点「对答案」"],
        "中正题是逐爻两态题。这里坏掉说明新壳没有把两态作答交给 core 判卷，" +
          "或者判卷结果没有标回行上——同样是「静态 HTML 看着正常」的那类故障",
        [
          `依据条数=${依据}（应为 6）`,
          `计分文案=${JSON.stringify(摘要)}（应形如「6 爻标对 N 爻」）`,
          "检查 drill-specs.ts 里 zhong-zheng 是否接到 line-pair 壳",
          "检查 line-pair-shell.tsx 的 judge() 是否把 marks 映射成 { zhong, zheng } 数组"
        ]
      )
    ).toBe(true);
  }, 30_000);

  it("枚举题组：选项可选，判卷给出正确答案与依据", async () => {
    await cdp.send("Page.navigate", { url: `${base}${CHOICE_DRILL_PAGE}` });
    await cdp.waitFor("枚举题板就绪", `document.querySelectorAll('.sa-drill').length >= 5`);

    const 首题徽章 = await cdp.evalJs<string>(
      `document.querySelectorAll('.sa-drill')[0].querySelector('.sa-drill-badge').textContent`
    );
    expect(首题徽章, "天干地支页的第一道枚举题应是「天干阴阳五行」").toBe("天干阴阳五行");

    // 每个作答组各选第一个选项（阴阳 + 五行）。
    await cdp.evalJs(
      `[...document.querySelectorAll('.sa-drill')[0].querySelectorAll('.sa-drill-option-group')]
         .forEach(g => g.querySelector('.sa-drill-choice').click())`
    );
    await cdp.waitFor(
      "两个作答组都选上了",
      `document.querySelectorAll('.sa-drill')[0].querySelectorAll('.sa-drill-choice.is-selected').length === 2`
    );

    await cdp.evalJs(
      `[...document.querySelectorAll('.sa-drill')[0].querySelectorAll('.sa-drill-btn')]
         .find(b => b.textContent.includes('对答案')).click()`
    );
    await cdp.waitFor(
      "判卷结果与依据出现",
      `(() => {
         const d = document.querySelectorAll('.sa-drill')[0];
         return Boolean(d.querySelector('.sa-drill-feedback'))
           && d.querySelectorAll('.sa-drill-choice.is-correct, .sa-drill-choice.is-wrong').length >= 2;
       })()`
    );

    const 反馈 = await cdp.evalJs<string>(
      `document.querySelectorAll('.sa-drill')[0].querySelector('.sa-drill-feedback').textContent`
    );
    expect(
      反馈.includes("正确答案") && /天干|地支|阴阳|五行/.test(反馈),
      失败说明(
        "枚举题判卷后没有「正确答案 + 依据」",
        [`访问 ${base}${CHOICE_DRILL_PAGE}`, "第一题两组各选一项", "点「对答案」"],
        "枚举壳（选择题）把读者选择转成 core 的 response 形状。这里坏掉意味着" +
          "「选择 → 判卷 → 依据」这条链断在某一环，而静态 HTML 仍然看起来完整",
        [
          `反馈文本=${JSON.stringify(反馈)}`,
          "检查 choice-shell.tsx 的 responseOf 是否返回了 core 期望的形状",
          "检查 drill-specs.ts 里该题组的 groups / answer 是否成对",
          "检查 core 的 check() 是否返回了逐项结果"
        ]
      )
    ).toBe(true);
  }, 30_000);

  it("承乘比应题组：十五对逐对标标签，判卷给出十五行依据", async () => {
    await cdp.send("Page.navigate", { url: `${base}${RELATION_DRILL_PAGE}` });
    await cdp.waitFor(
      "十五对题板就绪",
      `document.querySelectorAll('.sa-drill-relation-row').length === 15`,
    );

    // 第一对标一个标签：「无」会清空同对已选，所以先点「比」再点「无」再点回「比」。
    await cdp.evalJs(
      `document.querySelector('.sa-drill-relation-row .sa-drill-choice').click()`,
    );
    await cdp.waitFor(
      "第一对被标上一个标签",
      `document.querySelectorAll('.sa-drill-relation-row')[0].querySelectorAll('.sa-drill-choice.is-selected').length === 1`,
    );
    await cdp.evalJs(
      `[...document.querySelectorAll('.sa-drill-relation-row')[0].querySelectorAll('.sa-drill-choice')]
         .find(b => b.textContent.trim() === '无').click()`,
    );
    const 无独占 = await cdp.evalJs<boolean>(
      `(() => {
         const chips = [...document.querySelectorAll('.sa-drill-relation-row')[0].querySelectorAll('.sa-drill-choice.is-selected')];
         return chips.length === 1 && chips[0].textContent.trim() === '无';
       })()`,
    );
    expect(无独占, "「无」没有独占第一对的标签（应清空同对已选的其他标签）").toBe(true);

    await cdp.evalJs(
      `[...document.querySelectorAll('.sa-drill-relation-row')[0].querySelectorAll('.sa-drill-choice')]
         .find(b => b.textContent.trim() === '比').click()`,
    );
    await cdp.evalJs(`document.querySelector('.sa-drill-btn.is-primary').click()`);
    await cdp.waitFor(
      "十五对判定落到页面",
      `document.querySelectorAll('.sa-drill-relation-row.is-correct, .sa-drill-relation-row.is-wrong').length === 15`,
    );

    const 依据 = await cdp.evalJs<number>(`document.querySelectorAll('.sa-drill-reason').length`);
    const 摘要 = await cdp.evalJs<string>(`document.querySelector('.sa-drill-summary').textContent`);
    expect(
      依据 === 15 && /15 对标对 \d+ 对/.test(摘要),
      失败说明(
        "承乘比应题组判卷后没有逐对判定与依据",
        [`访问 ${base}${RELATION_DRILL_PAGE}`, "第一对标「比」", "点「对答案」"],
        "十五对题是「同一题里十五个作答组」的题型。这里坏掉意味着标签没有逐对交回 core，" +
          "或者判卷结果没有标回行上——静态 HTML 里十五行依然一条不少",
        [
          `依据条数=${依据}（应为 15）`,
          `计分文案=${JSON.stringify(摘要)}（应形如「15 对标对 N 对」）`,
          "检查 relation-board-shell.tsx 是否按 core 的书写顺序交回 tags",
          "检查 drill-specs.ts 里 cheng-cheng-bi-ying 是否接到 relation-board 壳"
        ]
      )
    ).toBe(true);

    const 日志 = await cdp.evalJs<Array<{ type: string; target_id: string | null }>>(
      `(() => { try { return JSON.parse(localStorage.getItem('hlw_learning_log') ?? '[]'); } catch { return []; } })()`
    );
    expect(
      日志.some((e) => e.type === "drill_submit" && e.target_id === "cheng-cheng-bi-ying"),
      "承乘比应判卷后没有写本地学习日志（trackDrillSubmit 没接上）"
    ).toBe(true);
  }, 30_000);

  /** 给一页里的下拉框赋值：React 只认原生 setter + change 事件，直接改 value 不触发 onChange。 */
  const 设下拉 = `(el, value) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    setter.call(el, value);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }`;

  it("纳甲题组：六爻各填干支，判卷给出六行依据", async () => {
    await cdp.send("Page.navigate", { url: `${base}${NAJIA_DRILL_PAGE}` });
    await cdp.waitFor("纳甲题板就绪", `document.querySelectorAll('.sa-drill-line').length === 6`);

    const 徽章 = await cdp.evalJs<string>(
      `document.querySelector('.sa-drill-badge').textContent`
    );
    expect(徽章, "纳甲页的第一道题应是「纳甲」").toBe("纳甲");

    // 六行各填「甲 / 子」。答案未必对，但足以验证「选择 → 判卷 → 依据」整条链。
    const 填了 = await cdp.evalJs<number>(`(() => {
      const set = ${设下拉};
      const rows = [...document.querySelectorAll('.sa-drill-line')];
      rows.forEach((row) => {
        const [stem, branch] = row.querySelectorAll('.sa-drill-select');
        set(stem, '甲');
        set(branch, '子');
      });
      return rows.length;
    })()`);
    expect(填了, "纳甲题板不是六行").toBe(6);

    await cdp.waitFor(
      "六爻都填完，对答案可用",
      `!document.querySelector('.sa-drill-btn.is-primary').disabled`,
    );
    await cdp.evalJs(`document.querySelector('.sa-drill-btn.is-primary').click()`);
    await cdp.waitFor(
      "六行判定落到页面",
      `document.querySelectorAll('.sa-drill-line.is-correct, .sa-drill-line.is-wrong').length === 6`,
    );

    const 依据 = await cdp.evalJs<number>(`document.querySelectorAll('.sa-drill-reason').length`);
    const 摘要 = await cdp.evalJs<string>(`document.querySelector('.sa-drill-summary').textContent`);
    const 首条 = await cdp.evalJs<string>(`document.querySelector('.sa-drill-reason').textContent`);
    expect(
      依据 === 6 && /6 爻答对 \d+ 爻/.test(摘要) && /[甲乙丙丁戊己庚辛壬癸]/.test(首条),
      失败说明(
        "纳甲题组判卷后没有逐爻判定与干支依据",
        [`访问 ${base}${NAJIA_DRILL_PAGE}`, "六爻各填「甲 / 子」", "点「对答案」"],
        "纳甲的 response 要同时带上干、支与拼出的干支名（core 的 check 三样都比）。" +
          "这里坏掉通常是 responseOf 只回了一半，页面上却仍显示六行下拉框",
        [
          `依据条数=${依据}（应为 6）`,
          `计分文案=${JSON.stringify(摘要)}（应形如「6 爻答对 N 爻」）`,
          `首条依据=${JSON.stringify(首条)}（应含天干字）`,
          "检查 drill-specs.ts 里 najia 的 responseOf 是否拼了 name = 干 + 支"
        ]
      )
    ).toBe(true);

    const 日志 = await cdp.evalJs<Array<{ type: string; target_id: string | null }>>(
      `(() => { try { return JSON.parse(localStorage.getItem('hlw_learning_log') ?? '[]'); } catch { return []; } })()`
    );
    expect(
      日志.some((e) => e.type === "drill_submit" && e.target_id === "najia"),
      "纳甲判卷后没有写本地学习日志（trackDrillSubmit 没接上）"
    ).toBe(true);
  }, 30_000);

  it("六亲与六神题组：两种逐爻下拉题板同页可用，六亲可判卷", async () => {
    await cdp.send("Page.navigate", { url: `${base}${LINE_CHOICE_DRILL_PAGE}` });
    await cdp.waitFor("两道逐爻下拉题都就绪", `document.querySelectorAll('.sa-drill').length >= 2`);

    const 徽章 = await cdp.evalJs<string[]>(
      `[...document.querySelectorAll('.sa-drill-badge')].map(b => b.textContent)`
    );
    expect(徽章.slice(0, 2), "六亲与六神两题应依次出现在这一页").toEqual(["六亲", "六神"]);

    // 六神：一行 6 个选项，六行共 36 个（下拉把选项收在行内，六行高度不炸）。
    const 六神选项 = await cdp.evalJs<number>(
      `[...document.querySelectorAll('.sa-drill')][1].querySelectorAll('.sa-drill-select')[0].options.length`
    );
    expect(六神选项, "六神下拉应有 6 个选项 + 1 个「未选」").toBe(7);

    await cdp.evalJs(`(() => {
      const set = ${设下拉};
      const drill = document.querySelectorAll('.sa-drill')[0];
      drill.querySelectorAll('.sa-drill-select').forEach((el) => set(el, '父母'));
    })()`);
    await cdp.waitFor(
      "六亲六爻都填完",
      `!document.querySelectorAll('.sa-drill')[0].querySelector('.sa-drill-btn.is-primary').disabled`,
    );
    await cdp.evalJs(
      `document.querySelectorAll('.sa-drill')[0].querySelector('.sa-drill-btn.is-primary').click()`,
    );
    await cdp.waitFor(
      "六亲六行判定落到页面",
      `document.querySelectorAll('.sa-drill')[0].querySelectorAll('.sa-drill-line.is-correct, .sa-drill-line.is-wrong').length === 6`,
    );

    const 依据 = await cdp.evalJs<number>(
      `document.querySelectorAll('.sa-drill')[0].querySelectorAll('.sa-drill-reason').length`
    );
    const 摘要 = await cdp.evalJs<string>(
      `document.querySelectorAll('.sa-drill')[0].querySelector('.sa-drill-summary').textContent`
    );
    expect(
      依据 === 6 && /6 爻答对 \d+ 爻/.test(摘要),
      失败说明(
        "六亲题组判卷后没有逐爻判定与依据",
        [`访问 ${base}${LINE_CHOICE_DRILL_PAGE}`, "六爻全填「父母」", "点「对答案」"],
        "六亲按本卦宫五行与本爻地支五行比出来，答案只能来自 core。" +
          "这里坏掉说明逐爻下拉的作答没有交回 core，或判定没标回行",
        [`依据条数=${依据}（应为 6）`, `计分文案=${JSON.stringify(摘要)}`]
      )
    ).toBe(true);

    const 日志 = await cdp.evalJs<Array<{ type: string; target_id: string | null }>>(
      `(() => { try { return JSON.parse(localStorage.getItem('hlw_learning_log') ?? '[]'); } catch { return []; } })()`
    );
    expect(
      日志.some((e) => e.type === "drill_submit" && e.target_id === "liu-qin"),
      "六亲判卷后没有写本地学习日志（trackDrillSubmit 没接上）"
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
