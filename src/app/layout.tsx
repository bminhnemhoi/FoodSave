import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { Toaster } from "@/components/ui/sonner";
import { clientEnv } from "@/lib/env.client";

import "./globals.css";

/**
 * Be Vietnam Pro (SIL OFL 1.1, `fonts/OFL.txt`) — chữ giao diện mọi trang (DESIGN-SYSTEM §4.1). Tự host MỘT tệp
 * mỗi trọng lượng gộp đúng dải unicode "latin" + "vietnamese" của Google Fonts (≈ 16–17 KB/tệp, 4 tệp ≈ 68 KB)
 * thay cho 8 tệp preload + 3 tệp latin-ext tải muộn (≈ 98 KB) của next/font/google: ít request hơn, không
 * phụ thuộc mạng lúc build. Dựng bằng fontTools subset (bỏ hinting) từ BeVietnamPro-*.ttf của google/fonts.
 */
const beVietnamPro = localFont({
  variable: "--font-be-vietnam-pro",
  src: [
    { path: "./fonts/be-vietnam-pro-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/be-vietnam-pro-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/be-vietnam-pro-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/be-vietnam-pro-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_APP_URL),
  title: {
    default: "FoodSave — Cứu thực phẩm, minh bạch đến từng suất ăn",
    template: "%s · FoodSave",
  },
  description:
    "Mua suất ngon cuối ngày giảm 50% từ quán ăn gần bạn, đồng thời góp vào Quỹ Suất treo 0đ minh bạch trao bữa ăn đầy tôn trọng đến người cần.",
  keywords: [
    "FoodSave",
    "FoodSave Vietnam",
    "cứu thực phẩm",
    "suất ăn cuối ngày",
    "giảm lãng phí thực phẩm",
    "Quỹ Suất treo 0đ",
    "thiện nguyện minh bạch",
  ],
  applicationName: "FoodSave",
  authors: [{ name: "FoodSave Vietnam" }],
  creator: "FoodSave Vietnam",
  openGraph: {
    type: "website",
    locale: "vi_VN",
    alternateLocale: ["en_US"],
    siteName: "FoodSave",
    title: "FoodSave — Cứu thực phẩm, minh bạch đến từng suất ăn",
    description:
      "Đặt suất ngon cuối ngày giảm 50% từ quán ăn gần bạn và tiếp sức Quỹ Suất treo 0đ minh bạch tại Việt Nam.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "FoodSave — Cứu thực phẩm, minh bạch đến từng suất ăn",
    description: "Đặt suất ngon cuối ngày giảm 50% và tiếp sức Quỹ Suất treo 0đ minh bạch tại Việt Nam.",
  },
  appleWebApp: { capable: true, title: "FoodSave", statusBarStyle: "default" },
  robots: clientEnv.NEXT_PUBLIC_APP_ENV === "production" ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0e5b60",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full overflow-x-clip antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-clip">
        {children}
        <Toaster richColors closeButton position="top-center" />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
