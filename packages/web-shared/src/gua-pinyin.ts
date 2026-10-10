/**
 * 六十四卦拼音（带声调）。
 *
 * 说明：`gua/03_64卦/*.md` 真源当前未承载拼音字段，`HexagramSummary` 也无该字段，
 * 故暂以本表兜底；取不到时由调用方降级为 `slug`（优雅降级）。
 * 后续若 `from-gua` 在真源中补齐拼音，本表应随之退役（见
 * docs/topics/knowledge-model/hexagram-dimensions.md「维度字典与数据来源约束」）。
 */
export const HEXAGRAM_PINYIN: Record<number, string> = {
  1: "qián",
  2: "kūn",
  3: "zhūn",
  4: "méng",
  5: "xū",
  6: "sòng",
  7: "shī",
  8: "bǐ",
  9: "xiǎo xù",
  10: "lǚ",
  11: "tài",
  12: "pǐ",
  13: "tóng rén",
  14: "dà yǒu",
  15: "qiān",
  16: "yù",
  17: "suí",
  18: "gǔ",
  19: "lín",
  20: "guān",
  21: "shì kè",
  22: "bì",
  23: "bō",
  24: "fù",
  25: "wú wàng",
  26: "dà xù",
  27: "yí",
  28: "dà guò",
  29: "kǎn",
  30: "lí",
  31: "xián",
  32: "héng",
  33: "dùn",
  34: "dà zhuàng",
  35: "jìn",
  36: "míng yí",
  37: "jiā rén",
  38: "kuí",
  39: "jiǎn",
  40: "xiè",
  41: "sǔn",
  42: "yì",
  43: "guài",
  44: "gòu",
  45: "cuì",
  46: "shēng",
  47: "kùn",
  48: "jǐng",
  49: "gé",
  50: "dǐng",
  51: "zhèn",
  52: "gèn",
  53: "jiàn",
  54: "guī mèi",
  55: "fēng",
  56: "lǚ",
  57: "xùn",
  58: "duì",
  59: "huàn",
  60: "jié",
  61: "zhōng fú",
  62: "xiǎo guò",
  63: "jì jì",
  64: "wèi jì"
};

/**
 * 取卦拼音；缺失或为空时降级返回传入的兜底值（通常是 slug）。
 */
export function getHexagramPinyin(id: number, fallback = ""): string {
  const pinyin = HEXAGRAM_PINYIN[id];
  return pinyin && pinyin.trim() !== "" ? pinyin : fallback;
}
