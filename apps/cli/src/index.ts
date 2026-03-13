#!/usr/bin/env bun
import { parseArgs } from "util";
import { castRandom, castManual } from "@hlw/core";
import { encodeShare } from "@hlw/core";
import type { LineValue } from "@hlw/core";

const VERSION = "0.1.0";

function printUsage() {
  console.log(`
🧘 易经起卦 CLI 工具 v${VERSION}

用法:
  hexagram [选项]

选项:
  --random              随机起卦（三枚硬币法）
  --lines <values>     手动输入爻值（6个数字，用逗号分隔，如 6,7,8,9,6,8）
  --share              生成分享链接参数
  --help               显示帮助信息
  --version            显示版本信息

示例:
  hexagram --random                    # 随机起卦
  hexagram --lines 6,7,8,9,6,8        # 手动输入爻值起卦
  hexagram --lines 6,7,8,9,6,8 --share # 手动起卦并生成分享链接
`);
}

function parseLineValues(input: string): LineValue[] {
  const values = input.split(",").map((s) => parseInt(s.trim(), 10));
  if (values.length !== 6) {
    throw new Error("需要输入6个爻值");
  }
  for (const v of values) {
    if (![6, 7, 8, 9].includes(v)) {
      throw new Error("爻值必须是 6, 7, 8, 9 之一");
    }
  }
  return values as LineValue[];
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args.includes("--help")) {
    printUsage();
    process.exit(0);
  }

  if (args.includes("--version")) {
    console.log(`hexagrams-cli v${VERSION}`);
    process.exit(0);
  }

  try {
    const { values } = parseArgs({
      args,
      options: {
        random: { type: "boolean", default: false },
        lines: { type: "string", short: "l" },
        share: { type: "boolean", default: false },
        help: { type: "boolean", default: false },
      },
      strict: false,
    });

    let result;

    // 起卦方式只能选一种
    if (values.random && values.lines) {
      console.error("错误: --random 和 --lines 不能同时使用");
      process.exit(1);
    }

    if (values.random) {
      result = castRandom();
    } else if (values.lines) {
      const lines = parseLineValues(values.lines!);
      result = castManual(lines);
    } else {
      console.error("错误: 请指定起卦方式 (--random 或 --lines)");
      process.exit(1);
    }

    // 输出起卦结果
    console.log("\n📮 起卦结果:");
    console.log(JSON.stringify(result, null, 2));

    // 如果需要生成分享链接
    if (values.share) {
      const shareParams = encodeShare({
        h: result.primaryHexagramId,
        m: result.changingLines.join(","),
        src: result.source,
      });
      console.log("\n🔗 分享参数:");
      console.log(shareParams);
    }

    console.log("");
  } catch (error) {
    console.error(`错误: ${(error as Error).message}`);
    process.exit(1);
  }
}

main();
