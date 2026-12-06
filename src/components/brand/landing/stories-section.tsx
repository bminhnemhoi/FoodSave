import Image from "next/image";
import Link from "next/link";

import { IllustrativeTag } from "@/components/brand/marketing";
import { photo } from "@/components/brand/photos";
import { MARKET_FUND_PATH, MARKET_PROFILE_PATH } from "@/features/market/links";

const FEATURED = {
  photoId: "rau-cu-cho-gia-lai" as const,
  title:
    "Khi quầy bánh đóng cửa lúc 8 giờ tối: cách một tiệm nhỏ biến thực phẩm dư thành hàng trăm bữa ăn có ích",
  href: "#cach-hoat-dong",
  cta: "Đọc thêm",
};

const SIDE_STORIES = [
  {
    photoId: "banh-mi-ca-phe" as const,
    title: "Một nghìn đồng khi thanh toán: sức mạnh của những đóng góp nhỏ khi được tách bạch minh bạch",
    href: MARKET_FUND_PATH,
    cta: "Đọc thêm",
  },
  {
    photoId: "banh-mi-que" as const,
    title: "Nhận bữa ăn không cần xuất trình giấy tờ: giữ trọn phẩm giá cho người cần hỗ trợ",
    href: MARKET_PROFILE_PATH,
    cta: "Đọc thêm",
  },
  {
    photoId: "banh-mi" as const,
    title: "Vì sao bàn giao bằng QR và sổ tác động công khai là nền móng của niềm tin lâu dài",
    href: "#minh-bach",
    cta: "Đọc thêm",
  },
];

export function StoriesSection() {
  const featuredPhoto = photo(FEATURED.photoId);
  return (
    <section id="cau-chuyen" aria-labelledby="stories-heading" className="bg-bg py-20 sm:py-24">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 sm:px-8">
        <div>
          <p className="font-sans text-lg font-normal text-[#0E5B60]">Từ thực tế mỗi ngày</p>
          <h2
            id="stories-heading"
            className="mt-1.5 font-sans text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.15] font-bold tracking-[0.01em] text-[#054447] uppercase"
          >
            Những câu chuyện
          </h2>
        </div>

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-0">
          {/* Cột trái: câu chuyện nổi bật */}
          <article
            data-illustrative
            className="flex flex-col gap-5 lg:col-span-6 lg:border-r lg:border-[#0E5B60]/25 lg:pr-10"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-bg-sunken">
              <Image
                src={featuredPhoto.src}
                alt={featuredPhoto.alt}
                fill
                placeholder="blur"
                sizes="(min-width: 1024px) 48vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-[0.06em] text-[#0E5B60] uppercase">
                Góc nhìn cộng đồng
              </span>
              <IllustrativeTag />
            </div>
            <h3 className="font-sans text-[1.375rem] leading-[1.35] font-bold tracking-[-0.01em] text-[#054447]">
              {FEATURED.title}
            </h3>
            <div className="pt-1">
              <Link
                href={FEATURED.href}
                className="inline-flex min-h-10 items-center justify-center bg-[#7EB9B2]/55 px-5 font-sans text-xs font-bold tracking-[0.08em] text-[#054447] uppercase transition-colors hover:bg-[#7EB9B2]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E5B60]"
              >
                {FEATURED.cta}
              </Link>
            </div>
          </article>

          {/* Cột phải: 3 câu chuyện ngang ngăn cách bằng đường kẻ mảnh */}
          <div className="flex flex-col divide-y divide-[#0E5B60]/20 lg:col-span-6 lg:pl-10">
            {SIDE_STORIES.map((story) => {
              const p = photo(story.photoId);
              return (
                <article
                  key={story.title}
                  className="grid grid-cols-12 items-start gap-5 py-6 first:pt-0 last:pb-0"
                >
                  <div className="relative col-span-4 aspect-[4/3] overflow-hidden bg-bg-sunken">
                    <Image
                      src={p.src}
                      alt={p.alt}
                      fill
                      placeholder="blur"
                      sizes="(min-width: 1024px) 16vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="col-span-8 flex flex-col gap-3">
                    <h3 className="font-sans text-[0.9875rem] leading-[1.45] font-bold text-ink">
                      {story.title}
                    </h3>
                    <div>
                      <Link
                        href={story.href}
                        className="inline-flex min-h-9 items-center justify-center bg-[#7EB9B2]/55 px-4 font-sans text-[11px] font-bold tracking-[0.08em] text-[#054447] uppercase transition-colors hover:bg-[#7EB9B2]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E5B60]"
                      >
                        {story.cta}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
