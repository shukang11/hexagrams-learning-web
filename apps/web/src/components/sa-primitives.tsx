import { badgeClass, type BadgeVariant } from "@/lib/dom-atoms";
import { cn } from "@/lib/utils";

type CardVariant = "default" | "subtle" | "glow";

export function SaBadge({
  variant = "secondary",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return <span className={cn(badgeClass(variant), className)}>{children}</span>;
}

export function SaCard({
  variant = "default",
  className,
  children,
  id,
}: {
  variant?: CardVariant;
  className?: string;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={cn("sa-card", variant !== "default" && `sa-card--${variant}`, className)}
    >
      {children}
    </div>
  );
}
