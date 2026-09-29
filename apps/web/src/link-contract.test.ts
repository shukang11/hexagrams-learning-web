import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, extname, relative, dirname } from "node:path";
import { describe, expect, it } from "bun:test";

/**
 * 页面级链接契约门禁 —— AGENTS.md 声称 `bun test` 覆盖「死链」，但既有断言
 * （packages/data/scripts/gua-content.test.ts 的 DeadLinkIssue）只校验 `gua/` 正文里的
 * Markdown 链接，**不覆盖 apps/web 页面自身**。
 *
 * 后果：`pages/result.astro` 里的 `href="start.html"` / `href="gua-detail.html"`
 * 两个指向原型的死链长期存在，构建成功、测试全绿、点开即 404。
 *
 * 本测试扫描 `apps/web/src/**` 中的静态 `href` / `src`，断言每一处都指向
 * 真实存在的站内路由或 `public/` 静态资源。带 `${}` 插值、`#` 锚点开头的动态值一律跳过
 * （它们的取值域由各自的数据源负责，静态不可判定）。
 */

const srcDir = join(import.meta.dir);
const webRoot = join(srcDir, "..");
const pagesDir = join(srcDir, "pages");
const publicDir = join(webRoot, "public");

/**
 * 剔除 JS/TS 中的块注释与行注释，供「必须存在某调用」类断言使用。
 * 必要性：模块文件头常以注释解释某约定的来由（例如为何要挂 astro:page-load），
 * 若直接对原文 includes 关键字，注释文字会让断言永远为真。
 */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else out.push(path);
  }
  return out;
}

/**
 * 由 pages/ 目录推导 Astro 的路由集合。
 * `index.astro` → `/`，`gua/index.astro` → `/gua`，`gua/[slug].astro` → `/gua/*`（动态段）。
 */
function collectRoutes(): { exact: Set<string>; dynamic: string[] } {
  const exact = new Set<string>();
  const dynamic: string[] = [];
  for (const file of walk(pagesDir)) {
    const ext = extname(file);
    if (ext !== ".astro" && ext !== ".ts") continue;
    if (file.endsWith(".test.ts")) continue;

    let route = relative(pagesDir, file).replace(/\\/g, "/").replace(/\.(astro|ts)$/, "");
    const isDynamic = route.includes("[");
    route = route.replace(/\/index$/, "").replace(/^index$/, "");
    const normalized = route === "" ? "/" : `/${route}`;

    if (isDynamic) dynamic.push(normalized);
    else exact.add(normalized);
  }
  return { exact, dynamic };
}

const { exact: routes, dynamic: dynamicRoutes } = collectRoutes();

/** public/ 下的静态资源，按站内绝对路径登记。 */
function collectPublicAssets(): Set<string> {
  const assets = new Set<string>();
  if (!existsSync(publicDir)) return assets;
  for (const file of walk(publicDir)) {
    assets.add("/" + relative(publicDir, file).replace(/\\/g, "/"));
  }
  return assets;
}

const publicAssets = collectPublicAssets();

/** 动态路由 `/gua/*` 匹配 `/gua/anything`（非空且不再含 `/`）。 */
function matchesDynamic(pathname: string): boolean {
  for (const route of dynamicRoutes) {
    const parts = route.split("/");
    const target = pathname.split("/");
    if (parts.length !== target.length) continue;
    if (parts.every((seg, i) => seg.startsWith("[") ? target[i] !== "" : seg === target[i])) return true;
  }
  return false;
}

/** 判定一处站内路径是否可达（页面路由或 public 静态资源）。 */
function resolve(pathname: string): boolean {
  if (pathname === "/") return routes.has("/");
  const clean = pathname.replace(/\/$/, "");
  if (routes.has(clean) || routes.has(pathname)) return true;
  if (matchesDynamic(clean)) return true;
  if (publicAssets.has(pathname) || publicAssets.has(clean)) return true;
  // 目录索引：/gua/ → routes 里的 /gua
  return false;
}

interface LinkIssue {
  file: string;
  line: number;
  attr: string;
  value: string;
}

/**
 * 只扫 `.astro` 真标记文件。`.ts` 里出现的 `href="$2"` 之类是正则替换产物
 * （见 lib/markdown.ts 的行内链接渲染），不是可判定的静态链接目标。
 */
const sourceFiles = walk(srcDir).filter((f) => extname(f) === ".astro" && !f.endsWith(".test.ts"));

describe("页面级链接契约（无站内死链）", () => {
  it("每个静态 href/src 都指向存在的路由或 public 资源", () => {
    const issues: LinkIssue[] = [];

    for (const file of sourceFiles) {
      const lines = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
      lines.forEach((line, idx) => {
        for (const m of line.matchAll(/\b(href|src)=["']([^"']*)["']/g)) {
          const value = m[2].trim();
          // 跳过：插值、空值、纯锚点、外链、协议相对、mailto / tel / data:
          if (!value || value.includes("${") || value.startsWith("#")) continue;
          if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) continue;
          if (!value.startsWith("/")) {
            // 相对路径（如 `start.html`）在生产端会被解析成同目录资源，属原型漏改，一律拦下。
            issues.push({ file: relative(webRoot, file).replace(/\\/g, "/"), line: idx + 1, attr: m[1], value });
            continue;
          }
          // 去掉查询串与锚点后判定
          const pathname = value.split(/[?#]/)[0];
          if (resolve(pathname)) continue;
          issues.push({ file: relative(webRoot, file).replace(/\\/g, "/"), line: idx + 1, attr: m[1], value });
        }
      });
    }

    expect(
      issues,
      `站内死链（相对 .html 属原型残留，绝对路径必须命中路由或 public 资源）：\n` +
        issues.map((i) => `${i.file}:${i.line}  ${i.attr}="${i.value}"`).join("\n"),
    ).toEqual([]);
  });

  it("页面不存在指向原型目录（.html 演示稿）的链接", () => {
    const offenders: string[] = [];
    for (const file of sourceFiles) {
      const lines = readFileSync(file, "utf8").replace(/\r\n/g, "\n").split("\n");
      lines.forEach((line, idx) => {
        for (const m of line.matchAll(/\b(href|src)=["']([^"']*\.html)["']/g)) {
          offenders.push(`${relative(webRoot, file).replace(/\\/g, "/")}:${idx + 1}  ${m[2]}`);
        }
      });
    }
    expect(
      offenders,
      `页面还在引用 prototypes/*.html 演示稿（应改为真实 Astro 路由）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });
});

/**
 * 页面 `<script>` 运行时健全性门禁。
 *
 * 为什么需要它：`pages/start.astro` 曾引用**从未声明**的 `tabCoin` / `tabManual`：
 *
 *     tabCoin?.addEventListener("click", () => switchTab("coin"));
 *
 * `?.` 只保护「值是 null」，**不保护「标识符根本不存在」**—— 未声明的裸标识符会立即抛
 * `ReferenceError`，整个 `<script>` 模块中止，页面上所有 handler 都不会注册。
 * 表现为「点什么都不反应」，而 `bun test`、`astro build`、`astro check` 全绿
 * （它们不执行浏览器脚本，静态分析也看不出漏声明）。
 *
 * 本测试做两件事：
 *   1. 找出 `<script>` 中以 `foo?.` / `foo.bar` 形式使用、但本文件从未声明的裸标识符；
 *   2. 校验 `getElementById("x")` / `querySelector("#x")` 的目标在模板里真实存在。
 */
const JS_GLOBALS = new Set([
  "window", "document", "console", "Math", "Date", "JSON", "Number", "String", "Array",
  "Object", "Boolean", "Promise", "Set", "Map", "URL", "URLSearchParams", "Blob", "File",
  "FileReader", "navigator", "localStorage", "sessionStorage", "setTimeout", "clearTimeout",
  "setInterval", "clearInterval", "parseInt", "parseFloat", "isNaN", "isFinite",
  "requestAnimationFrame", "cancelAnimationFrame", "fetch", "alert", "confirm", "prompt",
  "queueMicrotask", "structuredClone", "globalThis", "CustomEvent", "Event", "HTMLElement",
  "Image", "Audio", "TextEncoder", "TextDecoder", "crypto", "performance", "undefined",
]);

/** 从参数列表里提取参数名（容忍 TS 类型标注、默认值、解构、剩余参数）。 */
function addParamNames(list: string, names: Set<string>): void {
  // 按顶层逗号切分（括号/花括号/中括号内的逗号不算）
  let depth = 0;
  let current = "";
  const parts: string[] = [];
  for (const ch of list) {
    if ("([{<".includes(ch)) depth++;
    else if (")]}>" .includes(ch)) depth--;
    if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
    } else current += ch;
  }
  parts.push(current);

  for (const rawPart of parts) {
    let part = rawPart.trim();
    if (!part) continue;
    // 去掉剩余参数与默认值
    part = part.replace(/^\.\.\./, "").replace(/=.*$/s, "").trim();
    // 解构参数：取内部的标识符
    if (part.startsWith("{") || part.startsWith("[")) {
      for (const m of part.matchAll(/(?:^|[,{\[])\s*([A-Za-z_$][\w$]*)\s*(?=[,}\]:]|$)/g)) names.add(m[1]);
      continue;
    }
    // 去掉 TS 类型标注：`detail: HexagramDetail | null` → `detail`
    const name = part.split(":")[0]!.trim();
    if (/^[A-Za-z_$][\w$]*$/.test(name)) names.add(name);
  }
}

/** 收集一个 JS 片段里被声明的标识符（含解构、import、函数、参数）。 */
function declaredNames(js: string): Set<string> {
  const names = new Set<string>();
  for (const m of js.matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of js.matchAll(/(?:const|let|var)\s+\{([^}]*)\}/g)) addParamNames(m[1], names);
  for (const m of js.matchAll(/(?:const|let|var)\s+\[([^\]]*)\]/g)) addParamNames(m[1], names);
  for (const m of js.matchAll(/function\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of js.matchAll(/import\s+([\s\S]*?)\s+from\s/g)) {
    for (const part of m[1].split(",")) {
      const name = part.replace(/[{}*]/g, "").split(/\s+as\s+/).pop()!.trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) names.add(name);
    }
  }
  // 箭头函数参数（含单参无括号）
  for (const m of js.matchAll(/\(([^()]*)\)\s*=>/g)) addParamNames(m[1], names);
  for (const m of js.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*)\s*=>/g)) names.add(m[1]);
  // 函数声明参数
  for (const m of js.matchAll(/function\s*[A-Za-z_$]?[\w$]*\s*\(([^)]*)\)/g)) addParamNames(m[1], names);
  for (const m of js.matchAll(/catch\s*\(\s*([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  return names;
}

describe("页面脚本运行时健全性", () => {
  const astroFiles = sourceFiles;

  it("<script> 中不存在未声明的裸标识符（防 ReferenceError 让整页失效）", () => {
    const offenders: string[] = [];
    for (const file of astroFiles) {
      const raw = readFileSync(file, "utf8");
      const relFile = relative(webRoot, file).replace(/\\/g, "/");
      const blocks = [...raw.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
      for (const block of blocks) {
        const js = block[1]!;
        const declared = declaredNames(js);
        const offset = block.index! + block[0].indexOf(block[1]!);
        // 只看「裸标识符 ?. 可选链」，这是最容易漏声明又不会报错的写法
        for (const m of js.matchAll(/(?<![\w.$])([A-Za-z_$][\w$]*)\?\./g)) {
          const name = m[1]!;
          if (declared.has(name) || JS_GLOBALS.has(name)) continue;
          const line = raw.slice(0, offset + m.index!).split("\n").length;
          offenders.push(`${relFile}:${line}  ${name}?.  ← 该标识符在本文件从未声明`);
        }
      }
    }
    expect(
      offenders,
      `未声明标识符（?. 不保护「不存在」，会抛 ReferenceError 并中止整个 <script>）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("非内联 <script> 不引用 frontmatter 变量（两者是不同模块，引用即运行时 ReferenceError）", () => {
    // 来源：YaoSandboxView 的 <script> 里写了 POS_NAMES[idx]，而 POS_NAMES 只在 frontmatter 声明
    // —— Astro 的非 inline <script> 会被单独打包，取不到 frontmatter 变量。
    // 它位于 forEach 回调里，所以模块能加载、构建与 bun test 全绿，只在**用户点击时**抛错，
    // 且抛错点在回调末尾，导致同一函数里后续的结果面板更新全部失效。
    // 既有的裸标识符门禁只看 `foo?.`，漏掉了这种不带可选链的引用。
    const offenders: string[] = [];
    for (const file of astroFiles) {
      const raw = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
      const relFile = relative(webRoot, file).replace(/\\/g, "/");
      const fm = raw.match(/^---\n([\s\S]*?)\n---/);
      if (!fm) continue;
      const fmNames = declaredNames(fm[1]!);
      if (fmNames.size === 0) continue;

      const blocks = [...raw.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*\bis:inline)[^>]*>([\s\S]*?)<\/script>/g)];
      for (const block of blocks) {
        const js = block[1]!;
        const localNames = declaredNames(js);
        const offset = block.index! + block[0].indexOf(js);
        for (const name of fmNames) {
          if (localNames.has(name) || JS_GLOBALS.has(name)) continue;
          for (const m of js.matchAll(new RegExp(`(?<![\\w.$])${name}(?![\\w$])`, "g"))) {
            // 跳过注释与字符串里的偶然命中（只看行内是否像代码引用实在难判，这里靠逐行排除注释）
            const lineStart = js.lastIndexOf("\n", m.index!) + 1;
            const lineText = js.slice(lineStart, js.indexOf("\n", m.index!) === -1 ? undefined : js.indexOf("\n", m.index!));
            if (/^\s*(\/\/|\*|\/\*)/.test(lineText)) continue;
            const line = raw.slice(0, offset + m.index!).split("\n").length;
            offenders.push(`${relFile}:${line}  ${name}  ← 只在 frontmatter 声明，<script> 取不到`);
          }
        }
      }
    }
    expect(
      offenders,
      `非内联 <script> 引用了 frontmatter 变量（运行时报 ReferenceError，且会让同一函数后续逻辑全部失效）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("getElementById 的目标在全仓库某个模板中存在（含被引入的子组件）", () => {
    // 注意：id 可能在子组件里（如 `#guaxuge-banner` 在 GuaxugeBanner.astro），
    // 因此判定域是「所有 .astro 的 id 并集」，而不是当前单文件。
    //
    // 判定的两个方向都要容忍动态拼接：
    //   - 模板侧 `id={`manual-text-${pos}`}`：Astro 表达式，取静态前缀 `manual-text-`；
    //   - 脚本侧 `byId(`manual-text-${pos}`)` 或 `byId("manual-text-" + pos)`：同样取前缀。
    // 前缀命中即视为可达（无法静态枚举 1..6，但能挡住「整个 id 名写错」这类真故障）。
    const allIds = new Set<string>();
    const allIdPrefixes = new Set<string>();
    for (const file of astroFiles) {
      const raw = readFileSync(file, "utf8");
      for (const m of raw.matchAll(/\bid="([^"]+)"/g)) allIds.add(m[1]!);
      // id={`x-${...}`} → 前缀 `x-`
      for (const m of raw.matchAll(/\bid=\{`([^`$]*)\$/g)) {
        if (m[1]) allIdPrefixes.add(m[1]);
      }
      // id={"x-" + ...} / id={`${...}-suffix`} 等：只要开头有静态串即登记
      for (const m of raw.matchAll(/\bid=\{\s*"([^"$]+)"\s*\+/g)) allIdPrefixes.add(m[1]!);
    }

    /** 一处 id 引用是否可达。 */
    const isReachable = (id: string): boolean => {
      // 1. 精确命中某个静态 id
      if (allIds.has(id)) return true;
      // 2. 命中模板侧动态 id 的静态前缀（id={`manual-text-${pos}`}）
      for (const prefix of allIdPrefixes) if (prefix && id.startsWith(prefix)) return true;
      // 3. 自身是前缀且存在以它开头的静态 id（脚本侧 byId(`tab-${m}`) 对 id="tab-coin"）
      for (const existing of allIds) if (existing.startsWith(id)) return true;
      return false;
    };

    const offenders: string[] = [];

    /**
     * 逐个校验一段 JS 里的 id 目标；`firstLine` 用于把行号映射回原文件。
     *
     * 四种写法都要认，否则门禁会变成真空（脚本抽离后普遍改走 `byId()` 包装）：
     *   document.getElementById("x")     （字面串）
     *   byId("x")                        （本仓库的包装函数）
     *   byId(`x-${p}`)                   （模板字面量 → 前缀）
     *   byId("x-" + p)                   （字符串拼接 → 前缀）
     */
    const ID_CALL = /(?:getElementById|byId)(?:<[^>]*>)?\(\s*(["`])([^"`]*)\1/g;
    const checkJs = (js: string, relFile: string, firstLine: number) => {
      for (const m of js.matchAll(ID_CALL)) {
        const quote = m[1];
        // 模板字面量截到首个 `${` 为止，取静态前缀；整名全动态（`${p}-x`）时为空串，无法判定
        const candidate = quote === "`" ? m[2]!.split("${")[0]! : m[2]!;
        if (!candidate) continue;
        if (isReachable(candidate)) continue;
        const line = firstLine + js.slice(0, m.index!).split("\n").length - 1;
        const tail = js.slice(m.index!).split("\n")[0]!;
        // 已用 ?. 容忍缺失的属已入库的退化，不在此拦（它确实不会崩）。
        if (/\?\./.test(tail)) continue;
        offenders.push(`${relFile}:${line}  #${candidate}（全仓库 .astro 中无此 id）`);
      }
    };

    for (const file of astroFiles) {
      const raw = readFileSync(file, "utf8");
      const relFile = relative(webRoot, file).replace(/\\/g, "/");
      for (const block of raw.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
        const firstLine = raw.slice(0, block.index!).split("\n").length;
        checkJs(block[1]!, relFile, firstLine);
      }
    }

    /**
     * 脚本抽离后的盲区补位：`scripts/**` 的 .ts 不在 .astro 的 <script> 里，
     * 原门禁扫不到（见 .agents/notes/implemented/2026-09-27-start-page-split.md）。
     * 这些模块在浏览器里执行，引用了不存在的 id 同样会静默失效。
     */
    for (const file of walk(join(srcDir, "scripts")).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
      const raw = readFileSync(file, "utf8");
      const relFile = relative(webRoot, file).replace(/\\/g, "/");
      checkJs(raw, relFile, 1);
    }

    expect(
      offenders,
      `脚本引用了不存在的 id（DOM 查不到 → 绑定静默失效 / 渲染无处可写）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("声明的变量在赋值后至少被读取一次（防「写了不读」的死变量噪音）", () => {
    // 两类来源：
    //   1. `const songBanner = document.getElementById("guaxuge-banner")`
    //      —— id 确实存在，所以「id 可达」门禁放行；但变量从未被读，是纯噪音：
    //      它让人误以为 `#guaxuge-banner` 的显隐由本脚本控制，而真实控制方是
    //      GuaxugeBanner.astro 自己。
    //   2. `let activeSongPairs = null`（写入 2 处、读取 0 处）
    //      —— 曾被连续推迟三次，因为「删掉一个状态变量」看起来是在裁决状态真源。
    //      最终由 minifier 自证无读者（产物里赋值被整段消除）后才删除。
    //      若这类只写不读的声明能当场被拦下，就不必靠人反复裁决。
    //
    // 判据：声明后的剩余代码里是否还有对该标识符的**标识符用法**（排除属性访问 `.name`）。
    // 保守起见只扫本地声明的 const/let/var，且要求赋值右侧是「同一语句内可静态看完」的简单形式，
    // 避免把「声明后由另一段逻辑间接受影响」的合法写法误伤。
    const DOM_QUERY = /(?:getElementById|querySelector|querySelectorAll|getElementsByClassName|getElementsByTagName|closest)\s*[(<]/;
    const offenders: string[] = [];

    const scanJs = (js: string, relFile: string, firstLine: number) => {
      // 逐条 `const|let|var NAME = ...;`（允许换行，按分号收口；DOM 查询通常单语句）
      for (const m of js.matchAll(/(?:^|\n)\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*([^;\n]*)/g)) {
        const name = m[1]!;
        const init = m[2]!.trim();
        // 只关心：DOM 查询结果，或裸初始化（null / undefined / 字面量）——
        // 后者正是 activeSongPairs 的形态（`let x = null` 后续只赋值不读）。
        // 函数声明、对象/数组解构、含逗号的复杂表达式一律跳过（易误伤）。
        const isDomQuery = DOM_QUERY.test(init);
        const isBareInit = /^(null|undefined|true|false|0|1|""|'')$/.test(init);
        if (!isDomQuery && !isBareInit) continue;
        if (/[,{}`]/.test(init) && !isDomQuery) continue;
        const declStart = m.index! + m[0]!.indexOf(name);
        const rest = js.slice(declStart + name.length);
        // 后续是否还有对该标识符的**读取**。
        // 关键：纯赋值（`x = ...` / `x += ...` / `x++`）不算读取 —— 否则
        // `let x = null; ... x = pairs;`（只写不读）会被误判为已使用。
        // 做法：逐个找出标识符出现处，排除「后面直接跟 = 但不跟 ==/===」与 ++/-- 赋值形态。
        const idRe = new RegExp(`(?<![\\w.$])${name.replace(/\$/g, "\\$")}(?![\\w$])`, "g");
        let read = false;
        for (const hit of rest.matchAll(idRe)) {
          const after = rest.slice(hit.index! + name.length);
          const afterTrim = after.replace(/^\s+/, "");
          // `x = ...`（排除 `x == ...`）与 `x++` / `x--` / `x += ...` 属写入，不是读取
          if (/^=(?!=)/.test(afterTrim)) continue;
          if (/^(\+\+|--)/.test(afterTrim)) continue;
          // `x += / -= / *= / /= ...` 以及 `x ||= ...` 等复合赋值也属写入
          if (/^[-+*/%&|^]?=(?!=)/.test(afterTrim)) continue;
          read = true;
          break;
        }
        if (read) continue;
        const line = firstLine + js.slice(0, declStart).split("\n").length - 1;
        offenders.push(`${relFile}:${line}  ${name} = ${init}  ← 声明后从未读取`);
      }
    };

    for (const file of astroFiles) {
      const raw = readFileSync(file, "utf8");
      const relFile = relative(webRoot, file).replace(/\\/g, "/");
      for (const block of raw.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
        const firstLine = raw.slice(0, block.index!).split("\n").length;
        scanJs(block[1]!, relFile, firstLine);
      }
    }
    for (const file of walk(join(srcDir, "scripts")).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))) {
      const relFile = relative(webRoot, file).replace(/\\/g, "/");
      scanJs(readFileSync(file, "utf8"), relFile, 1);
    }

    expect(
      offenders,
      `变量声明后从未被读取（死变量噪音，误导后人以为它在控制某状态）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });

  it("每个发起交互的页面模块都挂 astro:page-load 兜底（View Transitions 防漏）", () => {
    // 背景：全站启用 <ClientRouter />（components/Layout.astro）。跨页软导航时
    // Astro 只替换 <body> 并派发 astro:page-load，**不会重新求值页面模块**。
    // 因此只在模块顶层调一次 init() 的页面，用户从站内其它页「点链接进来」时
    // 所有监听器都不存在 —— 页面不报错、构建与测试全绿，只是点什么都不反应。
    //
    // 本缺陷已实际发生过四次：/start（铜钱等四模式失效）、/result（永远停在加载态）、
    // /（首页开始起卦无响应）、/gua/[slug]（沙盒/吸顶 Tab/教学抽屉失效）。
    // 此前仅有 /gua 由 gua-index-contract.test.ts 单页守护，其余三页是盲区。
    //
    // 判定：扫描 pages/ 下各页 <script> 直接引用的 scripts/ 模块，以及这些模块自身的
    // 依赖闭包；只要该模块向 DOM 绑定了监听器，就必须直接或间接挂上 astro:page-load。
    const pagesRoot = join(srcDir, "pages");
    const scriptsRoot = join(srcDir, "scripts");
    const offenders: string[] = [];

    /** 收集一个模块及其相对 import 的传递闭包（只限 src/ 内相对路径）。 */
    const moduleClosure = (entry: string): string[] => {
      const seen = new Set<string>();
      const stack = [entry];
      while (stack.length) {
        const file = stack.pop()!;
        // 目录、不存在、已访问：一律跳过（import 路径可能指向文件夹或资源文件）
        if (seen.has(file) || !existsSync(file) || !statSync(file).isFile()) continue;
        seen.add(file);
        const src = readFileSync(file, "utf8");
        for (const m of src.matchAll(/from\s*["'](\.\.?\/[^"']+)["']/g)) {
          const base = join(dirname(file), m[1]!);
          for (const cand of [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")]) {
            if (existsSync(cand) && statSync(cand).isFile() && !seen.has(cand)) stack.push(cand);
          }
        }
      }
      return [...seen];
    };

    for (const page of walk(pagesRoot).filter((f) => f.endsWith(".astro"))) {
      const raw = readFileSync(page, "utf8");
      const relPage = relative(webRoot, page).replace(/\\/g, "/");
      for (const block of raw.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
        const js = block[1]!;
        // 两种写法都要认：`import { x } from "..."` 与副作用导入 `import "..."`
        //（/result 用的正是后者，只匹配 from 会漏掉整页）。
        const entries = [
          ...js.matchAll(/from\s*["']([^"']*scripts\/[^"']+)["']/g),
          ...js.matchAll(/import\s*["']([^"']*scripts\/[^"']+)["']/g),
        ]
          .map((m) => {
            const rel = m[1]!.replace(/^.*?scripts\//, "scripts/");
            const base = join(srcDir, rel);
            // 页面写 `scripts/home/index`（目录形式）时，入口实际落在 index.ts
            for (const cand of [base, `${base}.ts`, join(base, "index.ts")]) {
              if (existsSync(cand) && statSync(cand).isFile()) return cand;
            }
            return base;
          });
        for (const entry of entries) {
          const closure = moduleClosure(entry);
          if (closure.length === 0) continue;
          const sources = closure.map((f) => stripComments(readFileSync(f, "utf8")));
          // 是否直接绑了交互监听器（忽略 window/document 的全局监听，它们不依赖本页 DOM）
          const bindsDom = sources.some((s) =>
            /\.addEventListener\(/.test(s) || /getElementById\(/.test(s),
          );
          if (!bindsDom) continue;
          // 兑底可以写在被引模块里，也可以直接写在页面的 <script> 里。
          // ⚠️ 必须在**剔注释后**匹配实际调用：不能只 includes 字符串，否则文件头
          // 「为何要挂 astro:page-load」的说明文字会让本断言永远为真（已踩过这条）。
          const HOOK = /addEventListener\(\s*["']astro:page-load["']/;
          const hasHook = HOOK.test(stripComments(js)) || sources.some((s) => HOOK.test(s));
          if (!hasHook) {
            const line = raw.slice(0, block.index!).split("\n").length;
            offenders.push(
              `${relPage}:${line}  引用了 ${relative(webRoot, entry).replace(/\\/g, "/")}，但未挂 astro:page-load 兜底`,
            );
          }
        }
      }
    }

    expect(
      offenders,
      `页面交互模块缺少 astro:page-load 兜底（从站内其它页软导航进来后交互全部静默失效）：\n${offenders.join("\n")}`,
    ).toEqual([]);
  });
});
