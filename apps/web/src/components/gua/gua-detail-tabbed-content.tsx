"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const TABS = [
  { id: "tab-relations", num: "1", label: "四维卦变与动态演化" },
  { id: "tab-yaoci", num: "2", label: "六爻辞传与当代决策" },
  { id: "tab-symbolism", num: "3", label: "万物类象与断卦要诀" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export type GuaDetailTabbedContentProps = {
  relations: ReactNode;
  yaoci: ReactNode;
  symbolism: ReactNode;
};

export function GuaDetailTabbedContent({ relations, yaoci, symbolism }: GuaDetailTabbedContentProps) {
  const [activeTab, setActiveTab] = useState<TabId>("tab-relations");
  const tabsWrapperRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const tabsWrapper = tabsWrapperRef.current;
    if (!tabsWrapper) return;

    const sentinel = document.createElement("div");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.style.cssText = "height:1px;margin-bottom:-1px;pointer-events:none;";
    tabsWrapper.parentElement?.insertBefore(sentinel, tabsWrapper);

    const readStickOffset = () => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue("--sa-navbar-height").trim();
      const parsed = Number.parseFloat(raw);
      return Number.isFinite(parsed) ? parsed : 0;
    };

    let stuckObserver: IntersectionObserver | undefined;
    let appliedOffset: number | null = null;
    const observeStuck = () => {
      const offset = readStickOffset();
      if (stuckObserver && offset === appliedOffset) return;
      appliedOffset = offset;
      stuckObserver?.disconnect();
      stuckObserver = new IntersectionObserver(
        ([entry]) => {
          tabsWrapper.classList.toggle("is-stuck", !entry.isIntersecting);
        },
        { rootMargin: `-${offset}px 0px 0px 0px`, threshold: 0 },
      );
      stuckObserver.observe(sentinel);
    };
    observeStuck();
    if (document.fonts?.ready) document.fonts.ready.then(observeStuck);
    window.addEventListener("load", observeStuck);
    window.addEventListener("resize", observeStuck, { passive: true });

    return () => {
      stuckObserver?.disconnect();
      sentinel.remove();
      window.removeEventListener("load", observeStuck);
      window.removeEventListener("resize", observeStuck);
    };
  }, []);

  const focusTab = (tabId: TabId) => {
    setActiveTab(tabId);
    queueMicrotask(() => {
      document.getElementById(`btn-${tabId}`)?.focus();
    });
  };

  const onTabListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const index = TABS.findIndex((t) => t.id === activeTab);
    const next =
      event.key === "ArrowRight"
        ? TABS[(index + 1) % TABS.length]
        : TABS[(index - 1 + TABS.length) % TABS.length];
    focusTab(next.id);
    event.preventDefault();
  };

  const panels: Record<TabId, ReactNode> = {
    "tab-relations": relations,
    "tab-yaoci": yaoci,
    "tab-symbolism": symbolism,
  };

  return (
    <>
      <nav
        ref={tabsWrapperRef}
        className="detail-sticky-tabs"
        id="detail-tabs-anchor"
        aria-label="卦象详情维度切换"
      >
        <div className="tabs-inner" role="tablist" onKeyDown={onTabListKeyDown}>
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`btn-${tab.id}`}
                className={`tab-btn${active ? " active" : ""}`}
                type="button"
                data-target={tab.id}
                role="tab"
                aria-selected={active}
                aria-controls={tab.id}
                tabIndex={active ? 0 : -1}
                onClick={() => {
                  const wasActive = activeTab === tab.id;
                  setActiveTab(tab.id);
                  const tabsWrapper = tabsWrapperRef.current;
                  if (!tabsWrapper) return;
                  const rect = tabsWrapper.getBoundingClientRect();
                  if (rect.top < 0 || wasActive) {
                    tabsWrapper.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
              >
                <span className="tab-num">{tab.num}</span>
                <span className="tab-text">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {TABS.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <section
            key={tab.id}
            id={tab.id}
            className={`tab-panel${active ? " active" : ""}`}
            role="tabpanel"
            aria-labelledby={`btn-${tab.id}`}
            hidden={!active}
          >
            {panels[tab.id]}
          </section>
        );
      })}
    </>
  );
}
