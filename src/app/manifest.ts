import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FoodSave — Cứu thực phẩm & Quỹ Suất treo 0đ",
    short_name: "FoodSave",
    description:
      "Đặt suất ngon cuối ngày giảm 50% từ quán ăn gần bạn và tiếp sức Quỹ Suất treo 0đ minh bạch tại Việt Nam.",
    lang: "vi",
    dir: "ltr",
    start_url: "/suat-cuoi-ngay",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f9f6ec",
    theme_color: "#0e5b60",
    categories: ["social", "food", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      // Logo "Bát lá" một màu (chỉ dùng kênh alpha) cho biểu tượng theo chủ đề / huy hiệu thông báo
      { src: "/icons/badge-96.png", sizes: "96x96", type: "image/png", purpose: "monochrome" },
    ],
  };
}
