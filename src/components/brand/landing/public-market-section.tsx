"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { MARKET_PATH, MARKET_SUPPORT_PATH } from "@/features/market/links";
import { dashboard } from "@/features/market/types";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

import { useLanding } from "./landing-context";
import {
  AnimatedProgressBar,
  CountUpNumber,
  FloatingCutout,
  Pressable,
  Reveal,
  StaggerCard,
  StaggerGroup,
} from "./motion-primitives";

function formatVnd(amount: number, locale: "vi-VN" | "en-US" = "vi-VN") {
  return `${Math.round(amount).toLocaleString(locale)} đ`;
}

interface PublicStats {
  openMeals: number;
  fund: number;
  supportCount: number;
  availableSupport: number;
}

interface FeaturedMeal {
  id: string;
  name: string;
  rescuePrice: number;
  originalPrice: number;
  remaining: number;
  pickupEnd: string;
  storeName: string;
  photo: string;
}

type LoadState =
  | { status: "loading" }
  | { status: "ready"; stats: PublicStats; meals: FeaturedMeal[]; now: number }
  | { status: "error" };

const DEFAULT_IMG = "/images/chia-suat-an.jpg";
const SAGE_PRESETS = [50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000];

function shortVndLabel(amount: number, isVi: boolean) {
  if (amount >= 1_000_000) {
    return isVi ? `${amount / 1_000_000}Tr đ` : `₫${amount / 1_000_000}M`;
  }
  return isVi ? `${amount / 1_000}K đ` : `₫${amount / 1_000}K`;
}

/**
 * Chuỗi phân khu toàn chiều ngang chuẩn foodbanking.org/vi:
 * 1. .rosemary (#2F8A80): Khối giới thiệu mô hình + ảnh thực phẩm cắt nền trang trí
 * 2. .parsley (#F9F6EC): Danh sách suất ngon cuối ngày thực tế từ Supabase
 * 3. .thyme (#FFBC38): Số liệu thực trạng & tác động tăng dần (CountUpNumber từ 0) + ảnh rau củ cắt nền
 * 4. .sage (#ED755B): Dải thúc đẩy quyên góp nhanh (mở modal với đúng số tiền) + Đăng ký đối tác + ảnh trái cây cắt nền
 */
export function PublicMarketSection() {
  const { lang, openDonateModal } = useLanding();
  const isVi = lang === "vi";
  const locale = isVi ? "vi-VN" : "en-US";
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function load() {
      const { data, error } = await supabase.rpc("meal_dashboard");
      if (!active) return;

      const parsed = dashboard.safeParse(data);
      if (error || !parsed.success) {
        setState({ status: "error" });
        return;
      }

      const d = parsed.data;
      const now = Date.now();
      const openRows = d.meals.filter((m) => !m.closed && m.stock > 0 && new Date(m.ends).getTime() > now);
      const buyableRows = openRows.filter((m) => m.stock - m.aid > 0);

      const stats: PublicStats = {
        openMeals: buyableRows.reduce((sum, m) => sum + (m.stock - m.aid), 0),
        fund: d.fund,
        supportCount: d.served,
        availableSupport: openRows.reduce((sum, m) => sum + m.aid, 0),
      };

      const meals: FeaturedMeal[] = buyableRows.slice(0, 3).map((m) => ({
        id: m.id,
        name: m.name,
        rescuePrice: m.price,
        originalPrice: m.original,
        remaining: m.stock - m.aid,
        pickupEnd: m.ends,
        storeName: m.shop || (isVi ? "Quán đối tác FoodSave" : "FoodSave Partner"),
        photo: m.photo
          ? m.photo.startsWith("org/")
            ? supabase.storage.from("media").getPublicUrl(m.photo).data.publicUrl
            : m.photo
          : DEFAULT_IMG,
      }));

      setState({ status: "ready", stats, meals, now });
    }

    void load();
    return () => {
      active = false;
    };
  }, [isVi]);

  const s =
    state.status === "ready" ? state.stats : { openMeals: 0, fund: 0, supportCount: 0, availableSupport: 0 };

  return (
    <>
      {/* 1. .rosemary — Khối #2F8A80 toàn chiều ngang + ảnh thực phẩm cắt nền trang trí kiểu GFN */}
      <section aria-labelledby="rosemary-heading" className="relative bg-[#F9F6EC] py-12 sm:py-16">
        <div className="relative mx-auto w-full max-w-[1680px] px-6 sm:px-10 lg:px-14">
          <div className="relative bg-[#2F8A80] px-7 py-14 text-[#F9F6EC] shadow-lg sm:px-12 sm:py-18 lg:px-16">
            {/* Hai ảnh thực phẩm cắt nền cỡ lớn & nghiêng góc sinh động hai góc phải — giữ trọn trong khung nhìn */}
            <FloatingCutout
              src="/brand/cutouts/bakery-cluster.png"
              direction="right"
              delay={0.18}
              className="absolute -top-18 right-5 hidden w-60 rotate-[14deg] lg:block xl:right-7 xl:w-[285px] 2xl:w-[325px]"
            />
            <FloatingCutout
              src="/brand/cutouts/bento-box.png"
              direction="right"
              delay={0.26}
              className="absolute right-5 -bottom-18 hidden w-56 rotate-[-13deg] lg:block xl:right-7 xl:w-[270px] 2xl:w-[305px]"
            />

            <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <Reveal direction="left" distance={34} className="lg:col-span-6">
                <h2
                  id="rosemary-heading"
                  className="text-[28px] leading-[1.22] font-bold tracking-[-0.01em] text-[#F9F6EC] sm:text-[36px]"
                >
                  {isVi
                    ? "Suất ăn cuối ngày: nền tảng giảm lãng phí và sẻ chia bền vững"
                    : "Evening Food Rescue: Building Blocks of Sustainable Giving"}
                </h2>
                <p className="mt-6 text-[18px] leading-[1.6] text-[#F9F6EC]/95">
                  {isVi
                    ? "Mỗi ngày, rất nhiều thực phẩm còn tươi ngon bị bỏ đi chỉ vì chưa bán hết trước giờ đóng cửa. FoodSave giúp quán đăng suất dư trong một phút và thu hồi chi phí ngay trong ngày."
                    : "Every evening, fresh, edible food goes unsold before closing time. FoodSave lets local shops list surplus meals in under a minute and recover costs the same day."}
                </p>
                <p className="mt-4 text-[18px] leading-[1.6] text-[#F9F6EC]/95">
                  {isVi
                    ? "Song song đó, mỗi khoản góp 1.000đ ở bước thanh toán và đóng góp trực tiếp được tách riêng trong Quỹ Suất treo — chi trả đúng giá vốn khi người được giới thiệu đến nhận suất 0đ."
                    : "Alongside this, every ₫1,000 roundup and direct donation is ring-fenced inside the Suspended Meal Fund — reimbursing exact ingredient cost whenever a referred neighbor claims a zero-cost meal."}
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
                  <Pressable>
                    <button
                      type="button"
                      onClick={() => openDonateModal(200_000)}
                      className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center bg-[#FFBC38] px-7 text-[14px] font-extrabold tracking-[0.07em] text-[#13261E] uppercase transition-colors hover:bg-[#ffd066] sm:w-auto"
                    >
                      {isVi ? "Góp Quỹ ngay" : "Donate Now"}
                    </button>
                  </Pressable>
                  <Pressable>
                    <Link
                      prefetch={false}
                      href={MARKET_PATH}
                      className="inline-flex min-h-12 w-full items-center justify-center border-2 border-[#F9F6EC]/85 px-7 text-[14px] font-extrabold tracking-[0.07em] text-[#F9F6EC] uppercase transition-colors hover:bg-[#F9F6EC] hover:text-[#054447] sm:w-auto"
                    >
                      {isVi ? "Tìm hiểu thêm" : "Learn More"}
                    </Link>
                  </Pressable>
                </div>
              </Reveal>

              <Reveal direction="right" delay={0.1} distance={34} className="lg:col-span-6">
                <div className="overflow-hidden border-4 border-[#F9F6EC]/25 bg-[#054447] shadow-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/tinh-nguyen-vien-dong-goi.jpg"
                    alt={
                      isVi
                        ? "Tình nguyện viên xếp trái cây và nhu yếu phẩm vào thùng giấy"
                        : "Volunteers packing fresh produce and groceries into boxes"
                    }
                    width={780}
                    height={520}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 2. .parsley — Suất ngon cuối ngày thực tế từ Supabase toàn chiều ngang + ảnh thực phẩm cắt nền lớn */}
      <section
        id="suat-cuoi-ngay"
        aria-labelledby="meals-heading"
        className="relative bg-[#F9F6EC] py-18 text-[#13261E] sm:py-22"
      >
        <div className="relative z-10 mx-auto w-full max-w-[1680px] px-6 sm:px-10 lg:px-14">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <Reveal direction="left" distance={26}>
              <p className="text-[28px] leading-[1.2] font-light text-[#0E5B60] sm:text-[34px]">
                {isVi ? "Đang mở hôm nay" : "Available Today"}
              </p>
              <h2
                id="meals-heading"
                className="mt-1 text-[30px] leading-[1.15] font-extrabold tracking-[0.02em] text-[#0E5B60] uppercase sm:text-[38px]"
              >
                {isVi ? "Suất ngon cuối ngày" : "Evening Rescue Meals"}
              </h2>
            </Reveal>

            <Reveal direction="right" delay={0.08} distance={26}>
              <Link
                prefetch={false}
                href={MARKET_PATH}
                className="inline-flex min-h-12 items-center justify-center gap-2 bg-[#A7C5BF] px-7 text-[14px] font-extrabold tracking-[0.07em] text-[#13261E] uppercase transition-colors hover:bg-[#0E5B60] hover:text-[#F9F6EC]"
              >
                <span>{isVi ? "Xem tất cả suất" : "View All Meals"}</span>
                <ArrowRight className="size-4.5" aria-hidden />
              </Link>
            </Reveal>
          </div>

          {state.status === "loading" && (
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-[400px] animate-pulse bg-[#EAE5D6]" />
              ))}
            </div>
          )}

          {state.status === "ready" && state.meals.length > 0 && (
            <StaggerGroup
              as="ul"
              ariaLabel={isVi ? "Danh sách suất đang có" : "Available rescue meals"}
              className="mt-10 grid gap-8 md:grid-cols-3"
            >
              {state.meals.map((m) => {
                const discountPct =
                  m.originalPrice > 0 ? Math.round((1 - m.rescuePrice / m.originalPrice) * 100) : 0;
                return (
                  <StaggerCard
                    as="li"
                    key={m.id}
                    className="flex flex-col overflow-hidden border border-[#E5DFD0] bg-white shadow-sm"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE5D6]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={m.photo}
                        alt={m.name}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover transition-transform duration-500 hover:scale-[1.04]"
                      />
                      {discountPct > 0 && (
                        <span className="absolute top-3 left-3 bg-[#FFBC38] px-3 py-1 text-xs font-extrabold tracking-[0.05em] text-[#13261E] uppercase shadow-sm">
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-7">
                      <p className="text-xs font-bold tracking-[0.08em] text-[#0E5B60] uppercase">
                        {m.storeName}
                      </p>
                      <h3 className="mt-2 text-[22px] leading-snug font-bold text-[#13261E]">{m.name}</h3>
                      <div className="mt-3 flex items-baseline gap-3">
                        <span className="text-[24px] font-extrabold text-[#054447]">
                          {formatVnd(m.rescuePrice)}
                        </span>
                        <del className="text-[15px] text-[#6B7270]">{formatVnd(m.originalPrice)}</del>
                      </div>
                      <p className="mt-2 text-[14px] text-[#555555]">
                        {isVi ? (
                          <>
                            Còn <strong className="text-[#13261E]">{m.remaining}</strong> suất ·{" "}
                            {Date.parse(m.pickupEnd) - state.now > 36 * 3_600_000
                              ? "Mở nhận cuối ngày hôm nay"
                              : `Hạn nhận ${formatDateTime(m.pickupEnd)}`}
                          </>
                        ) : (
                          <>
                            <strong className="text-[#13261E]">{m.remaining}</strong> left ·{" "}
                            {Date.parse(m.pickupEnd) - state.now > 36 * 3_600_000
                              ? "Open for evening pickup today"
                              : `Pickup by ${formatDateTime(m.pickupEnd)}`}
                          </>
                        )}
                      </p>
                      <div className="mt-6 pt-2">
                        <Link
                          prefetch={false}
                          href={`${MARKET_PATH}?mon=${encodeURIComponent(m.id)}`}
                          className="inline-flex min-h-11 items-center justify-center bg-[#A7C5BF] px-6 text-[13px] font-extrabold tracking-[0.07em] text-[#13261E] uppercase transition-colors hover:bg-[#0E5B60] hover:text-[#F9F6EC]"
                        >
                          {isVi ? "Đặt suất ngay" : "Reserve Meal"}
                        </Link>
                      </div>
                    </div>
                  </StaggerCard>
                );
              })}
            </StaggerGroup>
          )}

          {state.status === "ready" && state.meals.length === 0 && (
            <div className="mt-10 border border-[#DFD8C6] bg-white p-10 text-center">
              <p className="text-[18px] text-[#2D2D2D]">
                {isVi
                  ? "Hiện chưa có suất đang mở ở khung giờ này. Ghé lại vào cuối buổi chiều hoặc đăng ký đối tác mở quán đầu tiên."
                  : "No meals are currently open in this time window. Check back later this afternoon or register as a partner shop."}
              </p>
              <Link
                prefetch={false}
                href={MARKET_PATH}
                className="mt-5 inline-flex min-h-11 items-center justify-center bg-[#0E5B60] px-7 text-xs font-extrabold tracking-[0.07em] text-[#F9F6EC] uppercase hover:bg-[#054447]"
              >
                {isVi ? "Mở chợ suất cuối ngày" : "Open Rescue Market"}
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 3. .thyme — Nền vàng #FFBC38 toàn chiều ngang, số liệu thực tế tăng dần (CountUpNumber từ 0) + ảnh rau củ cắt nền */}
      <section
        id="tac-dong"
        aria-labelledby="impact-heading"
        className="relative bg-[#FFBC38] pt-20 pb-24 text-[#D24740] sm:pt-24 sm:pb-28"
      >
        {/* Ảnh dưa hấu, dứa tươi & rau củ cắt nền đặt tại vùng trống — giữ trọn 100% trong khung nhìn */}
        <FloatingCutout
          src="/brand/cutouts/watermelon.png"
          direction="right"
          delay={0.12}
          className="absolute -top-8 right-7 hidden w-52 rotate-[-14deg] lg:block xl:right-10 xl:w-60 2xl:right-14 2xl:w-68"
        />
        <FloatingCutout
          src="/brand/cutouts/pineapple.png"
          direction="right"
          delay={0.16}
          className="absolute right-[290px] -bottom-22 hidden w-44 rotate-[16deg] xl:block 2xl:right-[360px] 2xl:w-52"
        />
        <FloatingCutout
          src="/brand/cutouts/vegetables.png"
          direction="right"
          delay={0.22}
          className="absolute right-7 -bottom-24 hidden w-52 rotate-[-14deg] lg:block xl:right-10 xl:w-60 2xl:right-14 2xl:w-68"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1680px] px-6 sm:px-10 lg:px-14">
          <Reveal direction="up" distance={26} className="max-w-2xl">
            <p className="text-[28px] leading-[1.2] font-light text-[#D24740] sm:text-[34px]">
              {isVi ? "Thực trạng & hành động" : "Reality & Action"}
            </p>
            <h2
              id="impact-heading"
              className="mt-1 text-[32px] leading-[1.15] font-extrabold tracking-[0.02em] text-[#D24740] uppercase sm:text-[42px]"
            >
              {isVi ? "Con số và tác động thực tế" : "Real-World Numbers & Impact"}
            </h2>
          </Reveal>

          {/* Hàng 1: Số liệu vấn đề thực tế tăng dần (CountUp từ 0) + Thẻ trích dẫn khung #D24740 */}
          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            <Reveal direction="left" delay={0.05} distance={30} className="lg:col-span-4">
              <div className="flex h-full flex-col justify-between bg-[#F9F6EC] p-9 shadow-sm">
                <div>
                  <p className="text-[64px] leading-none font-extrabold tracking-[-0.03em] text-[#D24740] sm:text-[78px]">
                    <CountUpNumber value={8.8} decimals={1} duration={2200} locale={locale} />
                  </p>
                  <p className="mt-3 text-[16px] font-extrabold tracking-[0.05em] text-[#D24740] uppercase">
                    {isVi ? "Triệu tấn / năm" : "Million tons / year"}
                  </p>
                  <p className="mt-4 text-[17px] leading-[1.6] text-[#2D2D2D]">
                    {isVi
                      ? "Lượng thực phẩm bị thất thoát và lãng phí ước tính mỗi năm tại Việt Nam — tương đương hàng tỷ bữa ăn có thể cứu được."
                      : "Estimated food lost and wasted every year in Vietnam — equivalent to billions of meals that could be rescued."}
                  </p>
                </div>
                <p className="mt-6 text-xs font-semibold text-[#6B7270]">
                  {isVi
                    ? "Nguồn: Báo cáo CEL & Food Bank Việt Nam"
                    : "Source: CEL Consulting & Food Bank Vietnam"}
                </p>
              </div>
            </Reveal>

            <Reveal direction="up" delay={0.12} distance={30} className="lg:col-span-4">
              <div className="flex h-full flex-col justify-between bg-[#F9F6EC] p-9 shadow-sm">
                <div>
                  <p className="text-[64px] leading-none font-extrabold tracking-[-0.03em] text-[#D24740] sm:text-[78px]">
                    <CountUpNumber value={33} suffix="%" duration={2200} locale={locale} />
                  </p>
                  <p className="mt-3 text-[16px] font-extrabold tracking-[0.05em] text-[#D24740] uppercase">
                    {isVi ? "Lượng lương thực toàn cầu" : "Of global food produced"}
                  </p>
                  <p className="mt-4 text-[17px] leading-[1.6] text-[#2D2D2D]">
                    {isVi
                      ? "Gần 1/3 lượng thực phẩm sản xuất cho con người bị thất thoát hoặc bỏ phí trước khi đến bàn ăn của người tiêu dùng."
                      : "Nearly one-third of all food produced for human consumption is lost or wasted before reaching a plate."}
                  </p>
                </div>
                <p className="mt-6 text-xs font-semibold text-[#6B7270]">
                  {isVi
                    ? "Nguồn: Tổ chức Lương thực & Nông nghiệp (FAO)"
                    : "Source: Food and Agriculture Organization (FAO)"}
                </p>
              </div>
            </Reveal>

            <Reveal direction="right" delay={0.18} distance={30} className="lg:col-span-4">
              <div className="flex h-full flex-col justify-between border-[10px] border-[#D24740] bg-[#F9F6EC] p-8 text-[#13261E] shadow-sm">
                <div>
                  <p className="text-[44px] leading-none font-extrabold text-[#D24740]" aria-hidden>
                    “
                  </p>
                  <p className="mt-2 text-[20px] leading-[1.55] font-semibold text-[#13261E]">
                    {isVi
                      ? "Mỗi suất cuối ngày được giải cứu và mỗi 1.000đ góp vào Quỹ Suất treo trực tiếp biến thực phẩm dư thành bữa ăn 0đ trao đi đầy tôn trọng."
                      : "Every rescued evening meal and every ₫1,000 roundup directly turns surplus food into dignified zero-cost meals."}
                  </p>
                </div>
                <div className="mt-6">
                  <p className="text-xs font-extrabold tracking-[0.09em] text-[#D24740] uppercase">
                    {isVi ? "Mô hình hai vòng tròn · FoodSave" : "Two-Loop Model · FoodSave"}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Hàng 2: Số liệu thực tế trực tiếp từ FoodSave tăng dần từ 0 */}
          <div className="mt-8 grid gap-6 sm:gap-8 md:grid-cols-3">
            <Reveal direction="up" delay={0.08} distance={26}>
              <div className="h-full bg-[#F9F6EC] p-6 shadow-sm sm:p-9">
                <p className="text-[32px] leading-none font-extrabold whitespace-nowrap text-[#054447] sm:text-[44px] lg:text-[52px]">
                  <CountUpNumber value={s.fund} suffix={isVi ? " đ" : " ₫"} duration={2100} locale={locale} />
                </p>
                <p className="mt-3 text-[14px] font-extrabold tracking-[0.05em] text-[#0E5B60] uppercase">
                  {isVi ? "Số dư Quỹ Suất treo hiện tại" : "Current Suspended Meal Fund"}
                </p>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#2D2D2D]">
                  {isVi
                    ? "Tách biệt hoàn toàn khỏi tiền thanh toán đơn hàng; chỉ chi trả giá vốn khi quán giao suất treo 0đ."
                    : "Completely ring-fenced from order revenue; strictly reimburses ingredient cost upon meal handover."}
                </p>
              </div>
            </Reveal>

            <Reveal direction="up" delay={0.14} distance={26}>
              <div className="h-full bg-[#F9F6EC] p-6 shadow-sm sm:p-9">
                <p className="text-[32px] leading-none font-extrabold whitespace-nowrap text-[#054447] sm:text-[44px] lg:text-[52px]">
                  <CountUpNumber
                    value={s.availableSupport}
                    suffix={isVi ? " suất" : " meals"}
                    duration={1900}
                    locale={locale}
                  />
                </p>
                <p className="mt-3 text-[14px] font-extrabold tracking-[0.05em] text-[#0E5B60] uppercase">
                  {isVi ? "Suất treo 0đ đang sẵn sàng" : "Zero-Cost Meals Ready Now"}
                </p>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#2D2D2D]">
                  {isVi
                    ? "Ưu tiên giao cho người có mã giới thiệu cá nhân (hiệu lực 3 tháng, tối đa 1 suất mỗi ngày)."
                    : "Reserved for verified referral code holders (valid 3 months, up to 1 meal per day with dignity)."}
                </p>
              </div>
            </Reveal>

            <Reveal direction="up" delay={0.2} distance={26}>
              <div className="flex h-full flex-col justify-between bg-[#F9F6EC] p-6 shadow-sm sm:p-9">
                <div>
                  <p className="text-[32px] leading-none font-extrabold whitespace-nowrap text-[#054447] sm:text-[44px] lg:text-[52px]">
                    <CountUpNumber value={50} suffix="%" duration={1900} locale={locale} />
                  </p>
                  <p className="mt-3 text-[14px] font-extrabold tracking-[0.05em] text-[#0E5B60] uppercase">
                    {isVi ? "Mức giảm giá giải cứu mặc định" : "Default Rescue Discount"}
                  </p>
                </div>
                <div className="mt-6">
                  {(() => {
                    const fundedCapacity = Math.floor(s.fund / 20_000);
                    const goalMeals = Math.max(20, s.supportCount + s.availableSupport + fundedCapacity);
                    const progressVal =
                      s.supportCount > 0 ? s.supportCount : Math.min(goalMeals, fundedCapacity);
                    return (
                      <>
                        <div className="mb-2 flex justify-between text-xs font-bold text-[#2D2D2D]">
                          <span>
                            {s.supportCount > 0
                              ? isVi
                                ? `Đã phát: ${s.supportCount} suất`
                                : `Delivered: ${s.supportCount} meals`
                              : isVi
                                ? `Quỹ bảo trợ: ${fundedCapacity} suất`
                                : `Fund capacity: ${fundedCapacity} meals`}
                          </span>
                          <span>
                            {isVi
                              ? `Đang mở: ${s.availableSupport} suất`
                              : `Open: ${s.availableSupport} meals`}
                          </span>
                        </div>
                        <AnimatedProgressBar
                          label={isVi ? "Tiến độ Quỹ Suất treo" : "Suspended Meal Fund Progress"}
                          value={progressVal}
                          max={goalMeals}
                        />
                      </>
                    );
                  })()}
                </div>
              </div>
            </Reveal>
          </div>

          <Reveal direction="up" delay={0.18} distance={22} className="mt-10 flex flex-wrap gap-4">
            <Pressable>
              <button
                type="button"
                onClick={() => openDonateModal(200_000)}
                className="inline-flex min-h-[54px] cursor-pointer items-center justify-center bg-[#D24740] px-8 text-[14px] font-extrabold tracking-[0.07em] text-[#F9F6EC] uppercase shadow-sm transition-colors hover:bg-[#b53731]"
              >
                {isVi ? "Góp Quỹ Suất treo ngay" : "Donate to Meal Fund Now"}
              </button>
            </Pressable>
            <Pressable>
              <Link
                prefetch={false}
                href={MARKET_SUPPORT_PATH}
                className="inline-flex min-h-[54px] items-center justify-center bg-[#054447] px-8 text-[14px] font-extrabold tracking-[0.07em] text-[#F9F6EC] uppercase shadow-sm transition-colors hover:bg-[#0E5B60]"
              >
                {isVi ? "Nhập mã nhận suất 0đ" : "Redeem Zero-Cost Code"}
              </Link>
            </Pressable>
          </Reveal>
        </div>
      </section>

      {/* 4. .sage — Dải san hô #ED755B toàn chiều ngang giống GFN: chọn nhanh mức quyên góp mở Modal + Đối tác + ảnh cắt nền */}
      <section
        aria-labelledby="partner-heading"
        className="relative bg-[#ED755B] py-20 text-[#F9F6EC] sm:py-24"
      >
        {/* Ảnh trái cây nhiệt đới cắt nền cỡ lớn nghiêng góc sinh động góc dưới phải — giữ trọn trong khung nhìn */}
        <FloatingCutout
          src="/brand/cutouts/tropical-fruits.png"
          direction="right"
          delay={0.18}
          className="absolute right-7 -bottom-8 hidden w-64 rotate-[12deg] lg:block xl:right-10 xl:w-[295px] 2xl:right-14 2xl:w-[335px]"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1680px] px-6 sm:px-10 lg:px-14">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <Reveal direction="left" distance={34} className="lg:col-span-6">
              <p className="text-[28px] leading-[1.2] font-light text-[#F9F6EC] sm:text-[34px]">
                {isVi ? "Chung tay" : "Fuel Our Mission"}
              </p>
              <h2
                id="partner-heading"
                className="mt-1 text-[32px] leading-[1.15] font-extrabold tracking-[0.02em] text-[#F9F6EC] uppercase sm:text-[42px]"
              >
                {isVi ? "Đồng hành cùng FoodSave" : "Our Community Work"}
              </h2>
              <p className="mt-5 max-w-2xl text-[18px] leading-[1.6] text-[#F9F6EC]/95">
                {isVi
                  ? "Chọn nhanh một mức đóng góp để mở cổng quyên góp Quỹ Suất treo 0đ, hoặc đăng ký quán ăn / tổ chức thiện nguyện làm đối tác chính thức của FoodSave."
                  : "Pick a quick gift amount to open our Suspended Meal Fund checkout, or register your shop or charity as an official FoodSave partner."}
              </p>

              {/* Lưới chọn nhanh mức quyên góp giống $35-$1000 của foodbanking.org/vi */}
              <div className="mt-7 grid max-w-xl grid-cols-3 gap-3">
                {SAGE_PRESETS.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => openDonateModal(val)}
                    className="min-h-12 cursor-pointer border-2 border-[#F9F6EC]/45 bg-[#D24740]/45 px-3 text-[16px] font-extrabold text-[#F9F6EC] transition-all hover:-translate-y-0.5 hover:border-[#FFBC38] hover:bg-[#FFBC38] hover:text-[#13261E]"
                  >
                    {shortVndLabel(val, isVi)}
                  </button>
                ))}
              </div>

              <div className="mt-8 flex flex-wrap gap-4">
                <Pressable>
                  <Link
                    prefetch={false}
                    href="/register?tab=partner"
                    className="inline-flex min-h-[54px] items-center justify-center bg-[#054447] px-8 text-[14px] font-extrabold tracking-[0.07em] text-[#F9F6EC] uppercase shadow-sm transition-colors hover:bg-[#0E5B60]"
                  >
                    {isVi ? "Đăng ký làm đối tác" : "Become a Partner"}
                  </Link>
                </Pressable>
                <Pressable>
                  <button
                    type="button"
                    onClick={() => openDonateModal(200_000)}
                    className="inline-flex min-h-[54px] cursor-pointer items-center justify-center bg-[#FFBC38] px-8 text-[14px] font-extrabold tracking-[0.07em] text-[#13261E] uppercase shadow-sm transition-colors hover:bg-[#ffd066]"
                  >
                    {isVi ? "Chọn mức khác" : "Custom Amount"}
                  </button>
                </Pressable>
              </div>
            </Reveal>

            <Reveal direction="right" delay={0.12} distance={34} className="lg:col-span-6">
              <div className="overflow-hidden border-4 border-[#F9F6EC]/35 bg-[#D24740] shadow-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/rau-cu-cho-gia-lai.jpg"
                  alt={
                    isVi
                      ? "Cà rốt, cà chua bi và ớt xanh bày trên bao tải ở một chợ quê Gia Lai"
                      : "Fresh carrots, cherry tomatoes, and produce at a local Vietnamese market"
                  }
                  width={820}
                  height={510}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
