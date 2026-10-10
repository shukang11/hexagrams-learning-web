"use client";

import { useCallback, useState, type KeyboardEvent } from "react";
import { ALL_MODES, modeFromUrl, syncModeToUrl, type CastMode } from "@/hooks/start/cast-mode";

export function useCastMode() {
  const [mode, setModeState] = useState<CastMode>(() =>
    typeof window === "undefined" ? "coin" : modeFromUrl(),
  );

  const setMode = useCallback((next: CastMode) => {
    setModeState(next);
    syncModeToUrl(next);
  }, []);

  const onTabListKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const index = ALL_MODES.indexOf(mode);
      const next =
        event.key === "ArrowRight"
          ? ALL_MODES[(index + 1) % ALL_MODES.length]
          : ALL_MODES[(index - 1 + ALL_MODES.length) % ALL_MODES.length];
      setMode(next);
      event.preventDefault();
      queueMicrotask(() => {
        document.getElementById(`tab-${next}`)?.focus();
      });
    },
    [mode, setMode],
  );

  return { mode, setMode, onTabListKeyDown, ALL_MODES };
}
