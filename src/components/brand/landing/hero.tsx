"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { MARKET_PATH } from "@/features/market/links";

import { useLanding } from "./landing-context";
import { FloatingCutout, Pressable, Reveal } from "./motion-primitives";

/**
 * Hero (.caraway) chuẩn foodbanking.org/vi toàn chiều ngang màn hình:
 * - Nền teal #016D74 toàn màn hình, tuyên ngôn in đậm căn giữa màu #F9F6EC
 * - Nút "GÓP QUỸ SUẤT TREO" mở modal quyên góp chuẩn GFN
 * - Đáy khối là 2 ảnh biên tập rộng toàn khung kèm ảnh thực phẩm cắt nền trang trí góc
 */
export function Hero() {
  const { lang, openDonateModal } = useLanding();
  const isVi = lang === "vi";

  return (
    <section aria-labelledby="hero-heading" className="relative bg-[#016D74] text-[#F9F6EC]">
      {/* Ảnh thực phẩm cắt nền kích thước lớn & nghiêng nhiều góc độ sinh động hai bên mép Hero */}
      <FloatingCutout
        src="/brand/cutouts/banh-mi.png"
        direction="left"
        delay={0.18}
        className="absolute top-14 -left-24 hidden w-[260px] rotate-[-20deg] xl:block 2xl:-left-16 2xl:w-[370px]"
      />
      <FloatingCutout
        src="/brand/cutouts/avocado-citrus.png"
        direction="right"
        delay={0.24}
        className="absolute top-14 -right-24 hidden w-[260px] rotate-[18deg] xl:block 2xl:-right-14 2xl:w-[360px]"
      />
      <FloatingCutout
        src="/brand/cutouts/strawberries.png"
        direction="left"
        delay={0.32}
        className="absolute top-[320px] -left-10 hidden w-44 rotate-[26deg] xl:block 2xl:-left-6 2xl:w-56"
      />
      <FloatingCutout
        src="/brand/cutouts/oranges.png"
        direction="right"
        delay={0.36}
        className="absolute top-[330px] -right-12 hidden w-48 rotate-[-18deg] xl:block 2xl:-right-8 2xl:w-60"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1680px] flex-col items-center px-6 pt-10 pb-14 text-center sm:px-10 sm:pt-12 sm:pb-16 lg:px-14">
        <Reveal direction="down" distance={26}>
          <h1
            id="hero-heading"
            className="mx-auto max-w-[740px] text-[28px] leading-[1.28] font-bold tracking-[-0.015em] text-[#F9F6EC] sm:text-[36px] lg:text-[40px] xl:max-w-[740px] 2xl:max-w-[880px] 2xl:text-[44px]"
          >
            {isVi
              ? "Hàng triệu người đang thiếu bữa ăn đủ đầy trong khi gần 1/3 lượng thực phẩm bị thất thoát hoặc lãng phí. Điều đó không nhất thiết phải tiếp diễn."
              : "Millions of people face hunger while nearly one-third of all food is lost or wasted. It does not have to be this way."}
          </h1>
        </Reveal>

        <Reveal direction="up" delay={0.08} distance={18}>
          <p className="mx-auto mt-5 max-w-[700px] text-[18px] leading-[1.6] font-normal text-[#F9F6EC]/90 sm:text-[20px] 2xl:max-w-[780px]">
            {isVi
              ? "FoodSave kết nối suất ăn còn ngon cuối ngày từ các quán ăn địa phương đến người mua tiết kiệm và Quỹ Suất treo 0đ minh bạch."
              : "FoodSave connects surplus evening meals from local shops to budget-conscious diners and a transparent zero-cost Suspended Meal Fund."}
          </p>
        </Reveal>

        <Reveal direction="up" delay={0.14} distance={16}>
          <div className="mx-auto my-8 h-[3px] w-24 bg-[#FFBC38]" aria-hidden />
        </Reveal>

        <Reveal direction="up" delay={0.18} distance={20}>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Pressable>
              <Link
                prefetch={false}
                href={MARKET_PATH}
                className="inline-flex min-h-[54px] items-center justify-center gap-2.5 bg-[#FFBC38] px-8 text-[15px] font-extrabold tracking-[0.07em] text-[#13261E] uppercase shadow-sm transition-colors hover:bg-[#ffd066]"
              >
                <span>{isVi ? "Xem suất cuối ngày" : "Explore Evening Meals"}</span>
                <ArrowRight className="size-4.5" aria-hidden />
              </Link>
            </Pressable>
            <Pressable>
              <button
                type="button"
                onClick={() => openDonateModal(200_000)}
                className="inline-flex min-h-[54px] cursor-pointer items-center justify-center border-2 border-[#F9F6EC]/85 px-8 text-[15px] font-extrabold tracking-[0.07em] text-[#F9F6EC] uppercase transition-colors hover:bg-[#F9F6EC] hover:text-[#016D74]"
              >
                {isVi ? "Góp Quỹ Suất treo" : "Donate to Meal Fund"}
              </button>
            </Pressable>
          </div>
        </Reveal>

        {/* Hai ảnh biên tập trải ngang toàn màn hình kiểu .caraway của GFN */}
        <div className="mt-14 grid w-full grid-cols-1 gap-7 md:grid-cols-2 lg:mt-16 lg:gap-9">
          <Reveal direction="left" delay={0.14} distance={34}>
            <div className="overflow-hidden border-t-4 border-[#FFBC38] bg-[#054447] shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/chia-suat-an.jpg"
                alt={
                  isVi
                    ? "Tình nguyện viên trao hộp thực phẩm qua bàn cho người nhận"
                    : "Volunteers handing fresh meal boxes to community members"
                }
                width={840}
                height={525}
                fetchPriority="high"
                className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
            </div>
          </Reveal>

          <Reveal direction="right" delay={0.22} distance={34}>
            <div className="overflow-hidden border-t-4 border-[#ED755B] bg-[#054447] shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/trao-hop-thuc-pham.jpg"
                alt={
                  isVi
                    ? "Hai bàn tay trao nhận một hộp giấy đựng thực phẩm trước tán lá xanh"
                    : "Passing a warm surplus food box in a kraft container"
                }
                width={840}
                height={525}
                fetchPriority="high"
                className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
