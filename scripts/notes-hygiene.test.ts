/**
 * `.agents/notes/` 的卫生门禁（目前只守一条规则，②）。
 *
 * 规则②：`proposed/` 里的提案不得无限期挂着。
 *   提案进去之后既不落地也不否决，就会一直躺着。真实主因不是「没裁决」，而是
 *   **已裁决之后被当成进度跟踪器用**——那它就不是提案了。
 *   到期门禁是唯一能自动暴露这件事的机制：它不靠谁记得回来收尾。
 *
 * 规则文本：.agents/notes/README.md
 * 背景与讨论：AGENTS.md §6
 * 到期的正确动作写在下面失败信息里（失败信息就是执行指引）。
 */

import { describe, expect, it } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const NOTES_DIR = join(import.meta.dir, "..", ".agents", "notes");
const PROPOSED_DIR = join(NOTES_DIR, "proposed");

/** 提案允许在 proposed/ 停留的上限。到期必须裁决：落地或否决。 */
const MAX_AGE_DAYS = 90;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** 从 `yyyy-mm-dd-topic.md` 取出「首次提出日」；取不到返回 null */
function proposedAt(basename: string): Date | null {
  const matched = basename.match(/^(\d{4})-(\d{2})-(\d{2})-/);
  if (!matched) return null;
  const parsed = new Date(`${matched[1]}-${matched[2]}-${matched[3]}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function today(): Date {
  return new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
}

function ageInDays(at: Date): number {
  return Math.round((today().getTime() - at.getTime()) / MS_PER_DAY);
}

describe(".agents/notes 卫生", () => {
  const proposals = existsSync(PROPOSED_DIR)
    ? readdirSync(PROPOSED_DIR).filter((name) => name.endsWith(".md"))
    : [];

  it("proposed/ 的文件符合 yyyy-mm-dd-topic.md 命名（否则无法判龄）", () => {
    const nameless = proposals.filter((name) => proposedAt(name) === null);
    expect(
      nameless,
      "proposed/ 下有文件不符合 yyyy-mm-dd-topic.md 命名，无法判断提出日期。\n" +
        "  约定见 .agents/notes/README.md：日期取「首次提出日」。\n" +
        nameless.map((name) => `    · ${name}`).join("\n")
    ).toEqual([]);
  });

  it(`proposed/ 里没有超过 ${MAX_AGE_DAYS} 天未裁决的提案`, () => {
    const expired = proposals
      .map((name) => ({ name, at: proposedAt(name) }))
      .filter((row) => row.at !== null)
      .map((row) => ({ name: row.name, days: ageInDays(row.at as Date) }))
      .filter((row) => row.days > MAX_AGE_DAYS)
      .sort((a, b) => b.days - a.days);

    expect(
      expired.length,
      `❌ 有提案超过 ${MAX_AGE_DAYS} 天没裁决：\n` +
        expired.map((row) => `    · ${row.name}（${row.days} 天）`).join("\n") +
        "\n\n  这不是报错，是要求收尾。两条出路，按常见程度排：\n" +
        "    1. 已裁决、仍在办 → 把结论写成 implemented/\n" +
        "       （Problem / Alternatives / Decision / Consequences），\n" +
        "       未完成的部分移进 docs/topics/overview/roadmap.md，让路线图承担进度跟踪。\n" +
        "       ⚠️ 提案最常见的积压原因就是被当成进度跟踪器用——那它就不是提案。\n" +
        "    2. 尚未裁决 → 现在裁决：移入 implemented/ 或 rejected/，Status: 改成对应值。\n" +
        "       （implemented/ 里不得保留 ## Proposal，见 .agents/notes/README.md）\n" +
        "\n  为什么必须收尾而不是「再放一放」：提案躺在 proposed/ 里既不落地也不否决，就等于没有结论。\n" +
        "  而 rejected/ 目录至今为空——说明「否决」这个动作在仓库里还没有落脚点。"
    ).toBe(0);
  });
});
