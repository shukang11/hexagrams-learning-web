"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { DimensionKey, TeachingPayload } from "@/lib/gua-teaching";

type DrawerKey = DimensionKey | "more";

const TeachingContext = createContext<{
  openDrawer: (key: DrawerKey, trigger: HTMLElement | null) => void;
} | null>(null);

export function useTeachingDrawer(): { openDrawer: (key: DrawerKey, trigger: HTMLElement | null) => void } {
  const ctx = useContext(TeachingContext);
  if (!ctx) {
    throw new Error("useTeachingDrawer 须在 GuaDetailTeachingProvider 内使用");
  }
  return ctx;
}

export function GuaDetailTeachingProvider({
  teaching,
  children,
}: {
  teaching: TeachingPayload;
  children: ReactNode;
}) {
  const [drawerKey, setDrawerKey] = useState<DrawerKey | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openDrawer = useCallback((key: DrawerKey, trigger: HTMLElement | null) => {
    triggerRef.current = trigger;
    setDrawerKey(key);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (drawerKey) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [drawerKey]);

  const drawerModule =
    drawerKey === null
      ? null
      : drawerKey === "more"
        ? teaching.more
        : teaching.modules.find((m) => m.key === drawerKey) ?? null;

  const links =
    drawerKey === "more" && drawerModule && "links" in drawerModule && Array.isArray(drawerModule.links)
      ? drawerModule.links
      : [];

  const layer = drawerModule && "layer" in drawerModule ? drawerModule.layer : "";

  return (
    <TeachingContext.Provider value={{ openDrawer }}>
      {children}
      <dialog
        ref={dialogRef}
        id="teaching-drawer"
        className="teaching-drawer"
        aria-labelledby="drawer-title"
        onClose={() => {
          triggerRef.current?.focus();
          setDrawerKey(null);
        }}
        onClick={(event) => {
          const dialog = dialogRef.current;
          if (!dialog) return;
          const rect = dialog.getBoundingClientRect();
          const isInDialog =
            rect.top <= event.clientY &&
            event.clientY <= rect.top + rect.height &&
            rect.left <= event.clientX &&
            event.clientX <= rect.left + rect.width;
          if (!isInDialog) dialog.close();
        }}
      >
        <div className="drawer-content">
          <div className="drawer-header">
            <div>
              {layer ? (
                <span id="drawer-layer-badge" className="drawer-badge">{layer}</span>
              ) : (
                <span id="drawer-layer-badge" className="drawer-badge" hidden />
              )}
              <h2 id="drawer-title" className="drawer-title">{drawerModule?.title ?? ""}</h2>
            </div>
            <button
              type="button"
              className="drawer-close-btn"
              id="drawer-close-btn"
              aria-label="关闭教学抽屉"
              onClick={() => dialogRef.current?.close()}
            >
              ×
            </button>
          </div>

          <section className="drawer-block">
            <h3 className="drawer-sec-title"><span aria-hidden="true">💡</span> 通俗白话解析</h3>
            <p id="drawer-plain" className="drawer-box">{drawerModule?.plain ?? ""}</p>
          </section>

          <section className="drawer-block">
            <h3 className="drawer-sec-title"><span aria-hidden="true">📐</span> 象数推导原理</h3>
            <p id="drawer-logic" className="drawer-box">
              {drawerModule && "logic" in drawerModule ? drawerModule.logic : ""}
            </p>
          </section>

          <section className="drawer-block">
            <h3 className="drawer-sec-title"><span aria-hidden="true">📖</span> 经典文献出处</h3>
            <p id="drawer-cite" className="drawer-box drawer-cite">
              {drawerModule && "cite" in drawerModule ? drawerModule.cite : ""}
            </p>
          </section>

          {links.length > 0 && (
            <section className="drawer-block" id="drawer-links-block">
              <h3 className="drawer-sec-title"><span aria-hidden="true">🧭</span> 相关维度入口</h3>
              <ul id="drawer-links" className="drawer-links">
                {links.map((link) => (
                  <li key={`${link.label}-${link.value}`}>
                    {link.href ? (
                      <Link href={link.href}>{link.label}：{link.value}</Link>
                    ) : (
                      `${link.label}：${link.value}`
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </dialog>
    </TeachingContext.Provider>
  );
}
