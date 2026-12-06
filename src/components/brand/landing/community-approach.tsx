"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { MARKET_PATH } from "@/features/market/links";

import { useLanding } from "./landing-context";
import { FloatingCutout, Reveal } from "./motion-primitives";

/**
 * Khối .sumac chuẩn foodbanking.org/vi toàn chiều ngang:
 * - Nền #F9F6EC, tiêu đề 2 lớp tự nhiên & ảnh khay tre cắt nền lớn trang trí góc
 */
export function CommunityApproach() {
  const { lang, openDonateModal } = useLanding();
  const isVi = lang === "vi";

  return (
    <section
      id="cach-hoat-dong"
      aria-labelledby="approach-heading"
      className="relative bg-[#F9F6EC] py-20 text-[#13261E] sm:py-24"
    >
      <FloatingCutout
        src="/brand/cutouts/bell-peppers.png"
        direction="left"
        delay={0.16}
        className="absolute -top-12 left-7 hidden w-[200px] rotate-[16deg] min-[1400px]:left-10 min-[1400px]:w-[245px] xl:block 2xl:left-14 2xl:w-[280px]"
      />
      <FloatingCutout
        src="/brand/cutouts/bamboo-tray.png"
        direction="right"
        delay={0.2}
        className="absolute -top-14 right-7 hidden w-[210px] rotate-[14deg] min-[1400px]:right-10 min-[1400px]:w-[255px] xl:block 2xl:right-14 2xl:w-[290px]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1680px] px-6 sm:px-10 lg:px-14">
        <Reveal
          direction="up"
          distance={24}
          className="mx-auto max-w-[620px] text-center xl:max-w-[660px] 2xl:max-w-[820px]"
        >
          <p className="text-[28px] leading-[1.2] font-light text-[#0E5B60] sm:text-[34px]">
            {isVi ? "Mô hình của FoodSave" : "Our Community Model"}
          </p>
          <h2
            id="approach-heading"
            className="mt-1 text-[30px] leading-[1.15] font-extrabold tracking-[0.02em] text-[#0E5B60] uppercase sm:text-[38px]"
          >
            {isVi ? "Tiếp cận từ cộng đồng" : "Community-Led Approach"}
          </h2>
          <p className="mt-5 text-[18px] leading-[1.6] text-[#2D2D2D] sm:text-[20px]">
            <strong className="font-bold text-[#13261E]">
              {isVi ? "Sứ mệnh của chúng tôi rất đơn giản: " : "Our mission is simple: "}
            </strong>
            {isVi
              ? "kết nối thực phẩm còn tốt từ quán ăn cuối ngày đến người mua tiết kiệm và người cần suất ăn 0đ."
              : "connect good evening surplus food from local shops with budget-smart diners and neighbors who need zero-cost meals."}
          </p>
        </Reveal>

        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-10">
          <Reveal direction="left" delay={0.08} distance={34}>
            <Link
              prefetch={false}
              href={MARKET_PATH}
              className="group relative block overflow-hidden bg-[#054447] shadow-md focus-visible:outline-2 focus-visible:outline-[#0E5B60]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/banh-mi-ngot-tiem-banh.jpg"
                alt={
                  isVi
                    ? "Khay mây đầy bánh mì ngọt vừa nướng trong một tiệm bánh ở TP. Hồ Chí Minh"
                    : "Freshly baked pastries in a local Vietnamese bakery"
                }
                width={820}
                height={520}
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div className="absolute bottom-0 left-0 flex w-[88%] max-w-[460px] items-center justify-between gap-4 bg-[#F9F6EC] px-7 py-6 transition-colors group-hover:bg-white">
                <h3 className="text-[20px] leading-[1.3] font-bold text-[#054447] sm:text-[23px]">
                  {isVi ? "Giải cứu suất ăn cuối ngày" : "Rescue Evening Surplus Meals"}
                </h3>
                <span className="inline-flex size-10 shrink-0 items-center justify-center bg-[#016D74] text-[#F9F6EC] transition-transform duration-300 group-hover:rotate-90">
                  <Plus className="size-5" aria-hidden />
                </span>
              </div>
            </Link>
          </Reveal>

          <Reveal direction="right" delay={0.14} distance={34}>
            <button
              type="button"
              onClick={() => openDonateModal(200_000)}
              className="group relative block w-full cursor-pointer overflow-hidden bg-[#054447] text-left shadow-md focus-visible:outline-2 focus-visible:outline-[#0E5B60]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/chia-suat-an.jpg"
                alt={
                  isVi
                    ? "Tình nguyện viên trao hộp thực phẩm qua bàn cho người nhận"
                    : "Volunteers delivering suspended zero-cost meals"
                }
                width={820}
                height={520}
                loading="lazy"
                decoding="async"
                className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div className="absolute bottom-0 left-0 flex w-[88%] max-w-[460px] items-center justify-between gap-4 bg-[#F9F6EC] px-7 py-6 transition-colors group-hover:bg-white">
                <h3 className="text-[20px] leading-[1.3] font-bold text-[#054447] sm:text-[23px]">
                  {isVi ? "Phát triển Quỹ Suất treo 0đ" : "Grow the Zero-Cost Meal Fund"}
                </h3>
                <span className="inline-flex size-10 shrink-0 items-center justify-center bg-[#016D74] text-[#F9F6EC] transition-transform duration-300 group-hover:rotate-90">
                  <Plus className="size-5" aria-hidden />
                </span>
              </div>
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
