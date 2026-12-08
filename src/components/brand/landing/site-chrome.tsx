"use client";

import { Globe, LayoutDashboard, LogIn, LogOut, Mail, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Logo } from "@/components/brand/logo";
import { signOut } from "@/features/auth/actions";
import { MARKET_PATH, MARKET_SUPPORT_PATH } from "@/features/market/links";
import { SUPPORT_EMAIL } from "@/lib/contact";
import type { HeaderViewer } from "@/core/access/resolve-home";

import { useLanding } from "./landing-context";
import { ScrollProgressBar } from "./motion-primitives";

/**
 * Header hai tầng gọn nhẹ (~80px tổng chiều cao — tối ưu cho laptop Windows 1366×768 / 150% scale):
 * - Không xuống dòng (whitespace-nowrap)
 * - Bản dịch VI/EN tự nhiên, xúc tích
 * - Logo & chữ FoodSave nổi bật, nút GÓP QUỸ & Ủng hộ Quỹ Suất treo mở modal quyên góp trực tiếp
 */
export function SiteHeader({ viewer = null }: { viewer?: HeaderViewer | null }) {
  const { lang, setLang, openDonateModal } = useLanding();
  const isVi = lang === "vi";
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const utilityNav = isVi
    ? [
        { href: "#tac-dong", label: "THỰC TRẠNG & TÁC ĐỘNG" },
        { href: "#cau-hoi-thuong-gap", label: "HỎI ĐÁP" },
        { href: `mailto:${SUPPORT_EMAIL}`, label: "LIÊN HỆ", external: true },
      ]
    : [
        { href: "#tac-dong", label: "REALITY & IMPACT" },
        { href: "#cau-hoi-thuong-gap", label: "FAQ" },
        { href: `mailto:${SUPPORT_EMAIL}`, label: "CONTACT", external: true },
      ];

  const mainNav = isVi
    ? [
        { href: MARKET_PATH, lead: "Giải cứu", label: "SUẤT CUỐI NGÀY" },
        { href: MARKET_SUPPORT_PATH, lead: "Nhận suất", label: "TREO 0Đ" },
        { href: "#cach-hoat-dong", lead: "Cách thức", label: "HOẠT ĐỘNG" },
        { href: "/register?tab=partner", lead: "Trở thành", label: "ĐỐI TÁC" },
        { action: "donate" as const, lead: "Ủng hộ", label: "QUỸ SUẤT TREO" },
      ]
    : [
        { href: MARKET_PATH, lead: "Rescue", label: "EVENING MEALS" },
        { href: MARKET_SUPPORT_PATH, lead: "Claim", label: "0Đ MEALS" },
        { href: "#cach-hoat-dong", lead: "How it", label: "WORKS" },
        { href: "/register?tab=partner", lead: "Become a", label: "PARTNER" },
        { action: "donate" as const, lead: "Support", label: "MEAL FUND" },
      ];

  return (
    <header className="sticky top-0 z-40 w-full shadow-md">
      <a
        href="#noi-dung"
        className="sr-only bg-[#F9F6EC] px-4 py-2 font-medium text-[#054447] focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        {isVi ? "Bỏ qua tới nội dung chính" : "Skip to main content"}
      </a>

      {/* .top-header bg-green4 (#054447) — cố định chiều cao 28px đồng bộ tuyệt đối với trang con */}
      <div className="hidden bg-[#054447] text-[#F9F6EC] md:block">
        <div className="mx-auto flex h-7 w-full max-w-[1680px] items-center justify-end gap-5 px-6 text-[11px] font-bold tracking-[0.07em] uppercase lg:px-12">
          {utilityNav.map((item) =>
            item.external ? (
              <a
                key={item.label}
                href={item.href}
                className="whitespace-nowrap transition-colors hover:text-[#FFBC38] focus-visible:outline-white"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.label}
                prefetch={false}
                href={item.href}
                className="whitespace-nowrap transition-colors hover:text-[#FFBC38] focus-visible:outline-white"
              >
                {item.label}
              </Link>
            ),
          )}

          {/* Bộ chuyển ngôn ngữ VI / EN */}
          <div
            role="group"
            aria-label={isVi ? "Chuyển ngôn ngữ" : "Switch language"}
            className="ml-1 inline-flex shrink-0 items-center gap-1 border-l border-white/25 pl-4"
          >
            <Globe className="mr-0.5 size-3.5 text-[#FFBC38]" aria-hidden />
            <button
              type="button"
              onClick={() => setLang("vi")}
              aria-pressed={lang === "vi"}
              className={`cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-extrabold transition-colors ${
                lang === "vi" ? "bg-[#FFBC38] text-[#13261E]" : "text-[#F9F6EC]/80 hover:text-white"
              }`}
            >
              VI
            </button>
            <span className="text-white/35">/</span>
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-extrabold transition-colors ${
                lang === "en" ? "bg-[#FFBC38] text-[#13261E]" : "text-[#F9F6EC]/80 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      {/* .main-header bg-green3 (#0E5B60) — gọn ~54px, tổng header chỉ ~82px tối ưu cho mọi màn hình laptop */}
      <div className="border-b border-white/10 bg-[#0E5B60]">
        <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5 lg:px-12">
          <Link
            prefetch={false}
            href="/"
            aria-label="FoodSave"
            className="group inline-flex shrink-0 items-center gap-1.5 focus-visible:outline-white sm:gap-2.5"
          >
            <Logo
              variant="mark"
              tone="white"
              decorative
              className="size-7 transition-transform duration-200 group-hover:scale-105 sm:size-10"
            />
            <span className="text-[18px] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-[#F9F6EC] sm:text-[26px]">
              Food<span className="text-[#FFBC38]">Save</span>
            </span>
          </Link>

          <nav
            aria-label={isVi ? "Điều hướng chính" : "Main navigation"}
            className="hidden items-stretch xl:flex"
          >
            {mainNav.map((item) =>
              "action" in item ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openDonateModal(200_000)}
                  className="flex shrink-0 cursor-pointer flex-col justify-center border-l border-white/25 px-4 py-0.5 text-left whitespace-nowrap transition-colors hover:bg-white/8 focus-visible:outline-white 2xl:px-5"
                >
                  <span className="text-[11px] leading-tight font-medium text-[#F9F6EC]/80">{item.lead}</span>
                  <span className="text-[13px] leading-tight font-extrabold tracking-[0.04em] text-[#F9F6EC] uppercase 2xl:text-[14px]">
                    {item.label}
                  </span>
                </button>
              ) : (
                <Link
                  key={item.href}
                  prefetch={false}
                  href={item.href}
                  className="flex shrink-0 flex-col justify-center border-l border-white/25 px-4 py-0.5 text-left whitespace-nowrap transition-colors first:border-l-0 hover:bg-white/8 focus-visible:outline-white 2xl:px-5"
                >
                  <span className="text-[11px] leading-tight font-medium text-[#F9F6EC]/80">{item.lead}</span>
                  <span className="text-[13px] leading-tight font-extrabold tracking-[0.04em] text-[#F9F6EC] uppercase 2xl:text-[14px]">
                    {item.label}
                  </span>
                </Link>
              ),
            )}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            {/* Nút đổi VI/EN gọn trên mobile */}
            <button
              type="button"
              onClick={() => setLang(isVi ? "en" : "vi")}
              aria-label={isVi ? "Switch to English" : "Chuyển sang Tiếng Việt"}
              className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1 border border-white/30 px-2 text-[11px] font-extrabold text-[#F9F6EC] uppercase transition-colors hover:bg-white/10 md:hidden"
            >
              <Globe className="size-3.5 text-[#FFBC38]" aria-hidden />
              <span>{isVi ? "EN" : "VI"}</span>
            </button>

            {viewer ? (
              <div className="hidden items-center gap-1 sm:inline-flex">
                <Link
                  prefetch={false}
                  href={viewer.portalHref}
                  title={viewer.fullName}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 border border-white/25 bg-white/10 px-3 text-[13px] font-bold whitespace-nowrap text-[#F9F6EC] transition-colors hover:bg-white/20"
                >
                  <LayoutDashboard className="size-4 text-[#FFBC38]" aria-hidden />
                  <span>{viewer.portalLabel}</span>
                </Link>
                <form action={signOut}>
                  <button
                    type="submit"
                    aria-label={isVi ? "Đăng xuất" : "Sign out"}
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center px-2.5 text-[13px] font-semibold text-[#F9F6EC]/85 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <LogOut className="size-4" aria-hidden />
                  </button>
                </form>
              </div>
            ) : (
              <Link
                prefetch={false}
                href="/login"
                aria-label={isVi ? "Đăng nhập" : "Sign in"}
                className="hidden min-h-9 min-w-9 shrink-0 items-center justify-center gap-1.5 px-2 text-[13px] font-bold whitespace-nowrap text-[#F9F6EC] transition-colors hover:bg-white/10 sm:inline-flex sm:min-h-10 sm:px-3.5 sm:text-[14px]"
              >
                <LogIn className="size-4" aria-hidden />
                <span>{isVi ? "Đăng nhập" : "Sign in"}</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => openDonateModal(200_000)}
              className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center bg-[#FFBC38] px-2.5 text-[11.5px] font-extrabold tracking-[0.04em] whitespace-nowrap text-[#13261E] uppercase shadow-sm transition-[background-color,transform] duration-150 hover:bg-[#ffd066] active:scale-[0.97] sm:min-h-10 sm:px-6 sm:text-[14px] sm:tracking-[0.07em]"
            >
              {isVi ? "Góp quỹ" : "Donate"}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-site-menu"
              aria-label={
                mobileNavOpen
                  ? isVi
                    ? "Đóng menu"
                    : "Close menu"
                  : isVi
                    ? "Mở menu điều hướng"
                    : "Open menu"
              }
              className="inline-flex min-h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center border border-white/25 text-[#F9F6EC] transition-colors hover:bg-white/10 xl:hidden"
            >
              {mobileNavOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            </button>
          </div>
        </div>

        {/* Ngăn kéo điều hướng trên mobile & tablet (< xl) */}
        {mobileNavOpen && (
          <nav
            id="mobile-site-menu"
            aria-label={isVi ? "Menu di động" : "Mobile navigation"}
            className="border-t border-white/15 bg-[#054447] px-4 py-3 xl:hidden"
          >
            <div className="mx-auto flex max-w-[1680px] flex-col">
              {mainNav.map((item) =>
                "action" in item ? (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      openDonateModal(200_000);
                    }}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between border-b border-white/10 py-2 text-left text-[14px] font-bold text-[#F9F6EC] hover:text-[#FFBC38]"
                  >
                    <span>
                      <span className="mr-1.5 font-normal text-[#F9F6EC]/75">{item.lead}</span>
                      <span className="uppercase">{item.label}</span>
                    </span>
                  </button>
                ) : (
                  <Link
                    key={item.href}
                    prefetch={false}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="flex min-h-11 items-center justify-between border-b border-white/10 py-2 text-[14px] font-bold text-[#F9F6EC] hover:text-[#FFBC38]"
                  >
                    <span>
                      <span className="mr-1.5 font-normal text-[#F9F6EC]/75">{item.lead}</span>
                      <span className="uppercase">{item.label}</span>
                    </span>
                  </Link>
                ),
              )}
              {viewer ? (
                <div className="mt-2 flex items-center gap-2 pt-2 sm:hidden">
                  <Link
                    prefetch={false}
                    href={viewer.portalHref}
                    onClick={() => setMobileNavOpen(false)}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 border border-white/25 bg-white/10 px-3 text-[13.5px] font-bold text-[#F9F6EC] hover:bg-white/20"
                  >
                    <LayoutDashboard className="size-4 text-[#FFBC38]" aria-hidden />
                    <span>{viewer.portalLabel}</span>
                  </Link>
                  <form action={signOut}>
                    <button
                      type="submit"
                      className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 border border-white/25 px-3.5 text-[13.5px] font-semibold text-[#F9F6EC]/90 hover:bg-white/10"
                    >
                      <LogOut className="size-4" aria-hidden />
                      <span>{isVi ? "Đăng xuất" : "Sign out"}</span>
                    </button>
                  </form>
                </div>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2.5 pt-2 sm:hidden">
                  <Link
                    prefetch={false}
                    href="/login"
                    onClick={() => setMobileNavOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 border border-white/30 bg-white/10 px-3 text-[13.5px] font-bold text-[#F9F6EC] hover:bg-white/20"
                  >
                    <LogIn className="size-4 text-[#FFBC38]" aria-hidden />
                    <span>{isVi ? "Đăng nhập" : "Sign in"}</span>
                  </Link>
                  <Link
                    prefetch={false}
                    href="/register"
                    onClick={() => setMobileNavOpen(false)}
                    className="inline-flex min-h-11 items-center justify-center bg-[#FFBC38] px-3 text-[13.5px] font-extrabold text-[#13261E] hover:bg-[#ffd066]"
                  >
                    {isVi ? "Đăng ký" : "Sign up"}
                  </Link>
                </div>
              )}
            </div>
          </nav>
        )}
      </div>
      <ScrollProgressBar />
    </header>
  );
}

/** Footer toàn chiều ngang chuẩn foodbanking.org/vi (.main-footer bg-darkgray #2D2D2D). */
export function SiteFooter() {
  const { lang, openDonateModal } = useLanding();
  const isVi = lang === "vi";

  const linkCls =
    "inline-flex min-h-10 items-center text-[16px] text-[#F9F6EC]/80 underline-offset-4 transition-colors hover:text-[#FFBC38] hover:underline";

  return (
    <footer className="bg-[#2D2D2D] text-[#F9F6EC]">
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-12 px-6 py-20 sm:px-10 lg:px-14">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="flex flex-col items-start gap-5 md:col-span-5">
            <div className="inline-flex items-center gap-3">
              <Logo variant="mark" tone="white" decorative className="size-11" />
              <span className="text-[28px] font-extrabold tracking-[-0.03em] text-[#F9F6EC]">
                Food<span className="text-[#FFBC38]">Save</span>
              </span>
            </div>
            <p className="max-w-md text-[16px] leading-[1.65] text-[#F9F6EC]/80">
              {isVi
                ? "Giải cứu suất ngon cuối ngày và vận hành Quỹ Suất treo 0đ minh bạch tại Việt Nam."
                : "Rescuing surplus evening meals and operating a transparent zero-cost Suspended Meal Fund in Vietnam."}
            </p>
            <div className="pt-1">
              <p className="text-xs font-bold tracking-[0.09em] text-[#F9F6EC]/55 uppercase">E-mail:</p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-1 inline-flex min-h-10 items-center gap-2 py-1 text-[16px] font-semibold text-[#FFBC38] underline-offset-4 hover:underline"
              >
                <Mail className="size-4.5" aria-hidden />
                {SUPPORT_EMAIL}
              </a>
            </div>
            <button
              type="button"
              onClick={() => openDonateModal(200_000)}
              className="mt-2 inline-flex min-h-12 cursor-pointer items-center justify-center bg-[#FFBC38] px-7 text-[14px] font-extrabold tracking-[0.08em] text-[#13261E] uppercase transition-colors hover:bg-[#ffd066]"
            >
              {isVi ? "Góp Quỹ Suất treo" : "Donate to Meal Fund"}
            </button>
          </div>

          <nav
            aria-label={isVi ? "Khám phá FoodSave" : "Explore FoodSave"}
            className="flex flex-col gap-1.5 md:col-span-3"
          >
            <h2 className="mb-2 text-xs font-bold tracking-[0.09em] text-[#F9F6EC]/55 uppercase">
              {isVi ? "Khám phá" : "Explore"}
            </h2>
            <Link prefetch={false} href={MARKET_PATH} className={linkCls}>
              {isVi ? "Suất cuối ngày" : "Evening Rescue Meals"}
            </Link>
            <Link prefetch={false} href={MARKET_SUPPORT_PATH} className={linkCls}>
              {isVi ? "Nhận suất treo 0đ" : "Claim Zero-Cost Meal"}
            </Link>
            <button
              type="button"
              onClick={() => openDonateModal(200_000)}
              className={`${linkCls} cursor-pointer text-left`}
            >
              {isVi ? "Quỹ Suất treo" : "Suspended Meal Fund"}
            </button>
            <Link prefetch={false} href="/register?tab=partner" className={linkCls}>
              {isVi ? "Đăng ký đối tác" : "Partner Registration"}
            </Link>
          </nav>

          <nav
            aria-label={isVi ? "Pháp lý và liên hệ" : "Legal & Contact"}
            className="flex flex-col gap-1.5 md:col-span-4"
          >
            <h2 className="mb-2 text-xs font-bold tracking-[0.09em] text-[#F9F6EC]/55 uppercase">
              {isVi ? "Thông tin & Pháp lý" : "Info & Legal"}
            </h2>
            <a href="#cau-hoi-thuong-gap" className={linkCls}>
              {isVi ? "Câu hỏi thường gặp" : "Frequently Asked Questions"}
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className={linkCls}>
              {isVi ? "Liên hệ chúng tôi" : "Contact Us"}
            </a>
            <Link prefetch={false} href="/terms" className={linkCls}>
              {isVi ? "Điều khoản dịch vụ" : "Terms of Service"}
            </Link>
            <Link prefetch={false} href="/privacy" className={linkCls}>
              {isVi ? "Chính sách bảo mật" : "Privacy Policy"}
            </Link>
            <Link prefetch={false} href="/credits" className={linkCls}>
              {isVi ? "Nguồn ảnh" : "Photo Credits"}
            </Link>
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/15 pt-7 text-[13px] text-[#F9F6EC]/60 sm:flex-row sm:justify-between sm:gap-6">
          <p>
            {isVi
              ? "© 2026 FoodSave · Dự án dự thi Đổi mới sáng tạo công nghệ trong thiện nguyện bền vững."
              : "© 2026 FoodSave · Sustainable Tech Innovation for Community Giving."}
          </p>
          <p className="sm:max-w-md sm:text-right">
            {isVi ? "Ảnh minh họa từ Pexels (giấy phép Pexels). " : "Editorial photos from Pexels. "}
            <Link prefetch={false} href="/credits" className="underline underline-offset-4 hover:text-white">
              {isVi ? "Xem nguồn ảnh" : "View credits"}
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
