"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sharePayloadToCastingResult, lineTitle, type CastingResult, type HexagramDetail } from "@hlw/core";
import { fetchHexagramDetail } from "@/lib/hexagram-detail";
import { copyText } from "@/lib/copy";
import { appendLearningLog } from "@/lib/learning-log";
import { showToast } from "@/lib/toast";
import {
  buildResultOutputText,
  changedLinesOf,
  type ResultOutputFormat,
} from "@/lib/result-page-helpers";
import { getQuestionFromSearch, parseShareFromLocation, startHrefForSource } from "@/lib/url";

export type ResultPagePhase =
  | { status: "loading" }
  | { status: "notice"; variant: "empty" | "error" }
  | {
      status: "ready";
      result: CastingResult;
      primary: HexagramDetail;
      changed: HexagramDetail | null;
      question?: string;
    };

export function useResultPage() {
  const [phase, setPhase] = useState<ResultPagePhase>({ status: "loading" });
  const [outputFormat, setOutputFormat] = useState<ResultOutputFormat>("prompt");
  const [ruleTableOpen, setRuleTableOpen] = useState(false);
  /** 同一次起卦只记一条 cast_created（重渲染 / 格式切换不得重复写入）。 */
  const lastCastKey = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const payload = parseShareFromLocation(window.location.search);
      if (!payload) {
        if (!cancelled) setPhase({ status: "notice", variant: "empty" });
        return;
      }

      try {
        const result = sharePayloadToCastingResult(payload);
        const [primary, changed] = await Promise.all([
          fetchHexagramDetail(result.primaryHexagramId),
          result.changedHexagramId ? fetchHexagramDetail(result.changedHexagramId) : Promise.resolve(null),
        ]);
        const question = getQuestionFromSearch(window.location.search);

        if (!primary) {
          if (!cancelled) setPhase({ status: "notice", variant: "error" });
          return;
        }

        // 本地留档：⏸️ 暂停中（2026-09-27）。
        // 原因：/history 页面已屏蔽，继续写入会在 IndexedDB 累积却无 UI 可读。
        // 决策记录：.agents/notes/implemented/2026-09-27-history-page-shelved.md
        //
        // try {
        //   await saveHistory(result);
        // } catch (err) {
        //   console.warn("保存历史记录失败", err);
        // }

        if (!cancelled) {
          setPhase({ status: "ready", result, primary, changed, question });
        }
      } catch (err) {
        console.error("加载卦象结果失败", err);
        if (!cancelled) setPhase({ status: "notice", variant: "error" });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  // 起卦留档：只写本地学习日志，不恢复已下线的 /history 页
  // （决策见 .agents/notes/implemented/2026-09-27-history-page-shelved.md）。
  // 一条 cast_created = 读者真的排出过这一卦；刷新会再记一条，这是有意的
  // （每次看到结果都算一次新的使用）。
  useEffect(() => {
    if (phase.status !== "ready") return;
    const { result } = phase;
    const key = `${result.primaryHexagramId}|${result.changingLines.join(",")}|${result.source}`;
    if (lastCastKey.current === key) return;
    lastCastKey.current = key;
    try {
      appendLearningLog(window.localStorage, {
        type: "cast_created",
        path: window.location.pathname,
        target_id: String(result.primaryHexagramId),
        payload: {
          primary_hexagram_id: result.primaryHexagramId,
          changed_hexagram_id: result.changedHexagramId ?? null,
          changing_lines: [...result.changingLines],
          source: result.source,
        },
      });
    } catch {
      // 隐私模式 / 配额满：留档失败不影响结果页。
    }
  }, [phase]);

  const outputText = useMemo(() => {
    if (phase.status !== "ready") return "";
    return buildResultOutputText(outputFormat, phase.result, phase.primary, phase.changed);
  }, [phase, outputFormat]);

  const copyShareLink = async () => {
    try {
      await copyText(window.location.href);
      showToast("复现链接已复制");
    } catch {
      showToast("复制失败，请手动复制浏览器地址栏");
    }
  };

  const copyOutput = async () => {
    if (!outputText) return;
    try {
      await copyText(outputText);
      showToast("内容已复制，可直接粘贴给 AI");
    } catch {
      showToast("复制失败，请手动选中文案复制");
    }
  };

  const downloadOutput = () => {
    if (!outputText) return;
    const ext = outputFormat === "json" ? "json" : "txt";
    const blob = new Blob([outputText], {
      type: outputFormat === "json" ? "application/json" : "text/plain",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hexagram-result.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("文件已下载");
  };

  const recastHref =
    phase.status === "ready" ? startHrefForSource(phase.result.source) : "/start/";

  return {
    phase,
    outputFormat,
    setOutputFormat,
    ruleTableOpen,
    setRuleTableOpen,
    outputText,
    copyShareLink,
    copyOutput,
    downloadOutput,
    recastHref,
    changedLinesOf,
    lineTitle,
  };
}
