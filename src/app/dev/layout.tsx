import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/** Các trang phát triển nội bộ chỉ mở khi chạy local/dev; ẩn hoàn toàn trên production. */
export default function DevLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
