/**
 * 全站瞬时反馈：Next 站使用 sonner（shadcn 推荐），由 layout 挂载 `<Toaster />`。
 */
import { toast } from "sonner";

export const TOAST_DURATION_MS = 2500;
export const TOAST_ELEMENT_ID = "toast";

export function showToast(text: string, variant: "info" | "success" | "error" = "info"): void {
  if (variant === "error") toast.error(text, { duration: TOAST_DURATION_MS });
  else if (variant === "success") toast.success(text, { duration: TOAST_DURATION_MS });
  else toast.message(text, { duration: TOAST_DURATION_MS });
}
