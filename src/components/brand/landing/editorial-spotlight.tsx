import Image from "next/image";
import Link from "next/link";

import { photo } from "@/components/brand/photos";
import { MARKET_FUND_PATH } from "@/features/market/links";

export function EditorialSpotlight() {
  const p = photo("tinh-nguyen-vien-dong-goi");
  return (
    <section aria-labelledby="spotlight-heading" className="bg-bg py-8 sm:py-12">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
        <div className="grid items-center gap-8 bg-[#2B7A72] px-6 py-10 text-white sm:px-10 sm:py-14 lg:grid-cols-12 lg:gap-10 lg:px-14">
          <div className="flex flex-col gap-5 lg:col-span-6">
            <h2
              id="spotlight-heading"
              className="font-sans text-[clamp(1.625rem,3vw,2.25rem)] leading-[1.2] font-bold tracking-[-0.015em] text-balance text-white"
            >
              Thực phẩm được giải cứu: nền tảng cộng đồng bền vững
            </h2>
            <p className="max-w-[52ch] text-[0.9875rem] leading-[1.7] text-white/90">
              Mỗi ngày, hàng tấn thực phẩm tươi ngon bị bỏ đi chỉ vì chưa kịp bán hết trước giờ đóng cửa —
              trong khi nhiều gia đình vẫn chật vật với bữa ăn hằng ngày.
            </p>
            <p className="max-w-[52ch] text-[0.9875rem] leading-[1.7] text-white/90">
              FoodSave biến khoảng trống đó thành cầu nối: quán thu hồi chi phí, người mua tiết kiệm, và Quỹ
              Suất treo âm thầm nâng đỡ những người cần nhất.
            </p>
            <div className="pt-2">
              <Link
                href={MARKET_FUND_PATH}
                className="inline-flex min-h-12 items-center justify-center bg-[#054447] px-6 font-sans text-xs font-bold tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#033234] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Tìm hiểu Quỹ Suất treo
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/11] w-full overflow-hidden shadow-3">
              <Image
                src={p.src}
                alt={p.alt}
                fill
                placeholder="blur"
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
