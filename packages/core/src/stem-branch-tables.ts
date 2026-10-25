import {
  branchOf,
  sexagenaryOf,
  stemOf,
  type BranchName,
  type StemName,
  type WuXing,
} from "./ganzhi";

export interface StemWuHe {
  stems: readonly [StemName, StemName];
  wuXing: WuXing;
}

const STEM_WU_HE: readonly StemWuHe[] = [
  { stems: ["甲", "己"], wuXing: "土" },
  { stems: ["乙", "庚"], wuXing: "金" },
  { stems: ["丙", "辛"], wuXing: "水" },
  { stems: ["丁", "壬"], wuXing: "木" },
  { stems: ["戊", "癸"], wuXing: "火" },
];

export function stemWuHe(left: string, right: string): StemWuHe | null {
  const a = stemOf(left).name;
  const b = stemOf(right).name;
  return (
    STEM_WU_HE.find(
      (row) =>
        (row.stems[0] === a && row.stems[1] === b) || (row.stems[0] === b && row.stems[1] === a),
    ) ?? null
  );
}

export type BranchGroupKind = "三合" | "三会" | "半合";

export interface BranchGroup {
  kind: BranchGroupKind;
  branches: readonly BranchName[];
  wuXing: WuXing;
}

const SAN_HE: readonly BranchGroup[] = [
  { kind: "三合", branches: ["申", "子", "辰"], wuXing: "水" },
  { kind: "三合", branches: ["寅", "午", "戌"], wuXing: "火" },
  { kind: "三合", branches: ["巳", "酉", "丑"], wuXing: "金" },
  { kind: "三合", branches: ["亥", "卯", "未"], wuXing: "木" },
];

const SAN_HUI: readonly BranchGroup[] = [
  { kind: "三会", branches: ["寅", "卯", "辰"], wuXing: "木" },
  { kind: "三会", branches: ["巳", "午", "未"], wuXing: "火" },
  { kind: "三会", branches: ["申", "酉", "戌"], wuXing: "金" },
  { kind: "三会", branches: ["亥", "子", "丑"], wuXing: "水" },
];

const BAN_HE: readonly BranchGroup[] = [
  { kind: "半合", branches: ["申", "子"], wuXing: "水" },
  { kind: "半合", branches: ["子", "辰"], wuXing: "水" },
  { kind: "半合", branches: ["寅", "午"], wuXing: "火" },
  { kind: "半合", branches: ["午", "戌"], wuXing: "火" },
  { kind: "半合", branches: ["巳", "酉"], wuXing: "金" },
  { kind: "半合", branches: ["酉", "丑"], wuXing: "金" },
  { kind: "半合", branches: ["亥", "卯"], wuXing: "木" },
  { kind: "半合", branches: ["卯", "未"], wuXing: "木" },
];

function hasAll(present: ReadonlySet<BranchName>, branches: readonly BranchName[]): boolean {
  return branches.every((name) => present.has(name));
}

export function groupsAmong(branches: readonly string[]): BranchGroup[] {
  const present = new Set(branches.map((name) => branchOf(name).name));
  const found: BranchGroup[] = [];
  for (const group of SAN_HE) {
    if (hasAll(present, group.branches)) found.push(group);
  }
  for (const group of SAN_HUI) {
    if (hasAll(present, group.branches)) found.push(group);
  }
  for (const group of BAN_HE) {
    const parent = SAN_HE.find(
      (full) => full.wuXing === group.wuXing && group.branches.every((name) => full.branches.includes(name)),
    );
    // 三合已齐就不再另报其中的半合，否则同一组局会被数两次。
    if (parent && hasAll(present, parent.branches)) continue;
    if (hasAll(present, group.branches)) found.push(group);
  }
  return found;
}

export type HiddenStemRole = "本气" | "中气" | "余气";

export interface HiddenStem {
  role: HiddenStemRole;
  stem: StemName;
}

const HIDDEN_STEMS: { [K in BranchName]: readonly HiddenStem[] } = {
  子: [{ role: "本气", stem: "癸" }],
  丑: [
    { role: "本气", stem: "己" },
    { role: "中气", stem: "癸" },
    { role: "余气", stem: "辛" },
  ],
  寅: [
    { role: "本气", stem: "甲" },
    { role: "中气", stem: "丙" },
    { role: "余气", stem: "戊" },
  ],
  卯: [{ role: "本气", stem: "乙" }],
  辰: [
    { role: "本气", stem: "戊" },
    { role: "中气", stem: "乙" },
    { role: "余气", stem: "癸" },
  ],
  巳: [
    { role: "本气", stem: "丙" },
    { role: "中气", stem: "庚" },
    { role: "余气", stem: "戊" },
  ],
  午: [
    { role: "本气", stem: "丁" },
    { role: "中气", stem: "己" },
  ],
  未: [
    { role: "本气", stem: "己" },
    { role: "中气", stem: "丁" },
    { role: "余气", stem: "乙" },
  ],
  申: [
    { role: "本气", stem: "庚" },
    { role: "中气", stem: "壬" },
    { role: "余气", stem: "戊" },
  ],
  酉: [{ role: "本气", stem: "辛" }],
  戌: [
    { role: "本气", stem: "戊" },
    { role: "中气", stem: "辛" },
    { role: "余气", stem: "丁" },
  ],
  亥: [
    { role: "本气", stem: "壬" },
    { role: "中气", stem: "甲" },
  ],
};

export function hiddenStems(branch: string): readonly HiddenStem[] {
  return HIDDEN_STEMS[branchOf(branch).name];
}

const NA_YIN_NAMES = [
  "海中金",
  "炉中火",
  "大林木",
  "路旁土",
  "剑锋金",
  "山头火",
  "涧下水",
  "城头土",
  "白蜡金",
  "杨柳木",
  "泉中水",
  "屋上土",
  "霹雳火",
  "松柏木",
  "长流水",
  "沙中金",
  "山下火",
  "平地木",
  "壁上土",
  "金箔金",
  "覆灯火",
  "天河水",
  "大驿土",
  "钗钏金",
  "桑柘木",
  "大溪水",
  "沙中土",
  "天上火",
  "石榴木",
  "大海水",
] as const;

export interface NaYinRecord {
  index: number;
  stem: StemName;
  branch: BranchName;
  name: string;
  naYin: string;
  wuXing: WuXing;
}

function elementOfNaYin(name: string): WuXing {
  const last = name.slice(-1);
  if (last === "木" || last === "火" || last === "土" || last === "金" || last === "水") return last;
  throw new Error(`纳音五行无法从名字读出：${name}`);
}

export function naYin(stem: string, branch: string): NaYinRecord {
  const pair = sexagenaryOf(stem, branch);
  const label = NA_YIN_NAMES[Math.floor(pair.index / 2)];
  if (!label) throw new Error(`纳音表缺第 ${pair.index} 柱`);
  return {
    index: pair.index,
    stem: pair.stem,
    branch: pair.branch,
    name: pair.name,
    naYin: label,
    wuXing: elementOfNaYin(label),
  };
}

const ANIMAL: { [K in BranchName]: string } = {
  子: "鼠",
  丑: "牛",
  寅: "虎",
  卯: "兔",
  辰: "龙",
  巳: "蛇",
  午: "马",
  未: "羊",
  申: "猴",
  酉: "鸡",
  戌: "狗",
  亥: "猪",
};

export function animalOf(branch: string): string {
  return ANIMAL[branchOf(branch).name];
}

export function hourLabelOf(branch: string): string {
  return `${branchOf(branch).name}时`;
}
