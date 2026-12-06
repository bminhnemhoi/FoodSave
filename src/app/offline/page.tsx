import { WifiOff } from "lucide-react";
import type { Metadata } from "next";

import { gfnFont } from "@/components/brand/fonts";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Mất kết nối", robots: { index: false } };

/** Trang dự phòng do service worker trả về khi mất mạng — đồng bộ màu thương hiệu FoodSave. */
export default function OfflinePage() {
  return (
    <main
      className={`${gfnFont.variable} flex min-h-dvh w-full flex-col items-center justify-center bg-[#F9F6EC] px-6 py-16 text-center font-[family-name:var(--font-gfn)] text-[#13261E]`}
    >
      <div className="flex max-w-md flex-col items-center border border-[#E2DCC9] bg-white p-9 shadow-sm">
        <div className="inline-flex items-center gap-2.5">
          <Logo variant="mark" tone="color" decorative className="size-10" />
          <span className="text-[24px] font-extrabold tracking-[-0.03em] text-[#054447]">
            Food<span className="text-[#0E5B60]">Save</span>
          </span>
        </div>
        <WifiOff aria-hidden className="mt-6 size-10 text-[#0E5B60]" />
        <h1 className="mt-4 text-2xl font-extrabold text-[#054447]">Bạn đang ngoại tuyến</h1>
        <p className="mt-2.5 text-[15px] leading-relaxed text-[#4A5A54]">
          Không kết nối được tới FoodSave. Kiểm tra mạng di động hoặc Wi-Fi rồi thử lại. Thao tác chưa gửi sẽ
          không bị mất khi bạn tải lại trang.
        </p>
        <a
          href="."
          className="mt-6 inline-flex min-h-11 items-center bg-[#FFBC38] px-7 text-xs font-extrabold tracking-[0.07em] text-[#13261E] uppercase transition-colors hover:bg-[#ffd066]"
        >
          Thử lại
        </a>
      </div>
    </main>
  );
}
