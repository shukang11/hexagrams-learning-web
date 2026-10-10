"use client";

import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-[var(--theme-surface)] group-[.toaster]:text-[var(--theme-text)] group-[.toaster]:border-[var(--theme-line)]",
          description: "group-[.toast]:text-[var(--theme-text-muted)]"
        }
      }}
      {...props}
    />
  );
};

export { Toaster };
