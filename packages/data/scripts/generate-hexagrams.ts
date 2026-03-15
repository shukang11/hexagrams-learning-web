/**
 * 64 卦数据生成器
 * 
 * 生成完整的 64 卦基础数据，并合并样本数据
 */

import sampleData from "../hexagrams-sample.json";

// 已知样本数据的八卦（从 sample 文件）
const SAMPLE_IDS = new Set(sampleData.map((h: any) => h.id));

// 合并样本数据
function mergeWithSample(generated: any[]): any[] {
  const sampleMap = new Map(sampleData.map((h: any) => [h.id, h]));
  
  return generated.map((hex) => {
    const sample = sampleMap.get(hex.id);
    if (sample) {
      // 使用样本数据
      return {
        ...hex,
        keywords: sample.keywords || [],
        guaci: sample.guaci || "",
        yaoci: sample.yaoci || [],
        notes: sample.notes
      };
    }
    // 使用生成的基础数据
    return {
      ...hex,
      keywords: ["待补充"],
      guaci: "（待补充）",
      yaoci: ["（待补充）"],
      notes: "数据待从 gua/ 目录解析补充"
    };
  });
}

// ... generate and merge

const generated = generateHexagrams();
const merged = mergeWithSample(generated);
console.log(JSON.stringify(merged, null, 2));

// 64 卦名称（文王卦序）
const HEXAGRAM_NAMES = [
  { id: 1, name: "乾", slug: "qian" },
  { id: 2, name: "坤", slug: "kun" },
  { id: 3, name: "屯", slug: "zhun" },
  { id: 4, name: "蒙", slug: "meng" },
  { id: 5, name: "需", slug: "xu" },
  { id: 6, name: "讼", slug: "song" },
  { id: 7, name: "师", slug: "shi" },
  { id: 8, name: "比", slug: "bi" },
  { id: 9, name: "小畜", slug: "xiaoxu" },
  { id: 10, name: "履", slug: "lv" },
  { id: 11, name: "泰", slug: "tai" },
  { id: 12, name: "否", slug: "pi" },
  { id: 13, name: "同人", slug: "tongren" },
  { id: 14, name: "大有", slug: "dayou" },
  { id: 15, name: "谦", slug: "qian" },
  { id: 16, name: "豫", slug: "yu" },
  { id: 17, name: "随", slug: "sui" },
  { id: 18, name: "蛊", slug: "gu" },
  { id: 19, name: "临", slug: "lin" },
  { id: 20, name: "观", slug: "guan" },
  { id: 21, name: "噬嗑", slug: "shike" },
  { id: 22, name: "贲", slug: "bi" },
  { id: 23, name: "剥", slug: "bo" },
  { id: 24, name: "复", slug: "fu" },
  { id: 25, name: "无妄", slug: "wangwu" },
  { id: 26, name: "大畜", slug: "daxu" },
  { id: 27, name: "颐", slug: "yi" },
  { id: 28, name: "大过", slug: "daguo" },
  { id: 29, name: "坎", slug: "kan" },
  { id: 30, name: "离", slug: "li" },
  { id: 31, name: "咸", slug: "xian" },
  { id: 32, name: "恒", slug: "heng" },
  { id: 33, name: "遁", slug: "dun" },
  { id: 34, name: "大壮", slug: "dazhuang" },
  { id: 35, name: "晋", slug: "jin" },
  { id: 36, name: "明夷", slug: "mingyi" },
  { id: 37, name: "家人", slug: "jiaren" },
  { id: 38, name: "睽", slug: "kui" },
  { id: 39, name: "蹇", slug: "jian" },
  { id: 40, name: "解", slug: "xie" },
  { id: 41, name: "损", slug: "sun" },
  { id: 42, name: "益", slug: "yi" },
  { id: 43, name: "夬", slug: "guai" },
  { id: 44, name: "姤", slug: "gou" },
  { id: 45, name: "萃", slug: "cui" },
  { id: 46, name: "升", slug: "sheng" },
  { id: 47, name: "困", slug: "kun" },
  { id: 48, name: "井", slug: "jing" },
  { id: 49, name: "革", slug: "ge" },
  { id: 50, name: "鼎", slug: "ding" },
  { id: 51, name: "震", slug: "zhen" },
  { id: 52, name: "艮", slug: "gen" },
  { id: 53, name: "渐", slug: "jian" },
  { id: 54, name: "归妹", slug: "guimei" },
  { id: 55, name: "丰", slug: "feng" },
  { id: 56, name: "旅", slug: "lv" },
  { id: 57, name: "巽", slug: "xun" },
  { id: 58, name: "兑", slug: "dui" },
  { id: 59, name: "涣", slug: "huan" },
  { id: 60, name: "节", slug: "jie" },
  { id: 61, name: "中孚", slug: "zhongfu" },
  { id: 62, name: "小过", slug: "xiaoguo" },
  { id: 63, name: "既济", slug: "jiji" },
  { id: 64, name: "未济", slug: "weiji" },
];

function idToTrigrams(id: number): { lower: string; upper: string } {
  // 文王卦序: id=1 -> 乾上乾下
  // id=1: bits = 63 = 0b111111
  // id=64: bits = 1 = 0b000001
  // 公式: bits = 64 - id
  const bits = 64 - id;
  const lowerIdx = bits & 0b111;        // bits 0-2 (下卦)
  const upperIdx = (bits >> 3) & 0b111; // bits 3-5 (上卦)
  return {
    lower: TRIGRAMS_BY_BITS[lowerIdx],
    upper: TRIGRAMS_BY_BITS[upperIdx],
  };
}

function generateHexagrams() {
  return HEXAGRAM_NAMES.map(({ id, name, slug }) => {
    const { lower, upper } = idToTrigrams(id);
    return {
      id,
      slug,
      name,
      upperTrigram: upper,
      lowerTrigram: lower,
      keywords: [], // 待填充
      guaci: "",   // 待从 md 文件解析
      yaoci: [],   // 待从 md 文件解析
    };
  });
}

// 输出 JSON
const hexagrams = generateHexagrams();
console.log(JSON.stringify(hexagrams, null, 2));
