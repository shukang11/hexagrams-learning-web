"use client";

/**
 * 页脚「导出学习日志 (.txt)」。
 *
 * 导出的是**面向大模型可读**的纯文本（由 `@hlw/web-shared/learning-log` 格式化），
 * 读者可以直接贴给任意 AI 继续讨论自己的学习轨迹。数据只读本机 localStorage，
 * 不请求任何接口——与 AGENTS.md §1「无长期后端」一致。
 *
 * 没有记录时给一句人话提示（而不是下载一个空文件），反馈沿用全站 sonner。
 */
import { formatLearningLogForModel, learningLogFileName, readLearningLog } from "@/lib/learning-log";
import { showToast } from "@/lib/toast";

export function LearningLogExportButton() {
  const download = () => {
    let events;
    try {
      events = readLearningLog(window.localStorage);
    } catch {
      showToast("浏览器不允许读取本地记录，请关掉隐私模式后再试");
      return;
    }

    if (events.length === 0) {
      showToast("还没有学习记录：先逛几页知识库、做一道练习或起一卦");
      return;
    }

    const text = formatLearningLogForModel(events);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = learningLogFileName();
    a.click();
    URL.revokeObjectURL(url);
    showToast(`已导出 ${events.length} 条学习记录`);
  };

  return (
    <button type="button" className="footer-log-btn" onClick={download}>
      导出学习日志 (.txt)
    </button>
  );
}
