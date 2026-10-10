"use client";

import { useEffect, useState } from "react";
import { useCastMode } from "@/hooks/use-cast-mode";

/** `/start` 客户端：问事与模式 Tab 受控；各起卦面板为 React 组件。 */
export function useStartPage() {
  const { mode, setMode, onTabListKeyDown, ALL_MODES } = useCastMode();
  const [question, setQuestion] = useState("");

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("q")?.trim();
    if (initial) setQuestion(initial);
  }, []);

  const clearQuestion = () => setQuestion("");

  return {
    mode,
    setMode,
    onTabListKeyDown,
    ALL_MODES,
    question,
    setQuestion,
    clearQuestion,
  };
}
