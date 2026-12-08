"use client";

import { LayoutDashboard, LogIn, LogOut, Mail, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactElement, type ReactNode } from "react";

import { gfnFont } from "@/components/brand/fonts";
import { DonateModal } from "@/components/brand/landing/donate-modal";
import { LandingProvider, useLanding } from "@/components/brand/landing/landing-context";
import { ScrollProgressBar } from "@/components/brand/landing/motion-primitives";
import { Logo } from "@/components/brand/logo";
import { signOut } from "@/features/auth/actions";
import { MARKET_LOGIN, MARKET_PATH, MARKET_SUPPORT_PATH } from "@/features/market/links";
import { SUPPORT_EMAIL } from "@/lib/contact";
import type { HeaderViewer } from "@/core/access/resolve-home";

import styles from "./saved-meal-frame.module.css";

export type SavedMealSection = "market" | "support" | "partner" | "legal";

type SavedMealFrameProps = {
  children: ReactNode;
  section?: SavedMealSection;
  viewer?: HeaderViewer | null;
  onSignOut?: () => Promise<void>;
  /** Chuyển tab tức thì khi đang ở trên /suat-cuoi-ngay. */
  onSelectSection?: (target: "market" | "support" | "fund") => void;
};

function SavedMealFrameInner({
  children,
  section,
  viewer,
  onSignOut,
  onSelectSection,
}: SavedMealFrameProps): ReactElement {
  const { openDonateModal } = useLanding();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const utilityNav = [
    { href: "/", label: "TRANG CHỦ" },
    { href: "/#tac-dong", label: "THỰC TRẠNG & TÁC ĐỘNG" },
    { href: "/#cau-hoi-thuong-gap", label: "HỎI ĐÁP" },
    { href: `mailto:${SUPPORT_EMAIL}`, label: "LIÊN HỆ", external: true },
  ];

  const mainNav: Array<{
    href?: string;
    lead: string;
    label: string;
    current?: boolean;
    sectionTarget?: "market" | "support";
    action?: "donate";
  }> = [
    {
      href: MARKET_PATH,
      lead: "Giải cứu",
      label: "SUẤT CUỐI NGÀY",
      current: section === "market",
      sectionTarget: "market",
    },
    {
      href: MARKET_SUPPORT_PATH,
      lead: "Nhận suất",
      label: "TREO 0Đ",
      current: section === "support",
      sectionTarget: "support",
    },
    { href: "/#cach-hoat-dong", lead: "Cách thức", label: "HOẠT ĐỘNG" },
    { href: "/register?tab=partner", lead: "Trở thành", label: "ĐỐI TÁC", current: section === "partner" },
    { action: "donate", lead: "Ủng hộ", label: "QUỸ SUẤT TREO" },
  ];

  const navItemCls = (active?: boolean) =>
    `flex shrink-0 cursor-pointer flex-col justify-center border-l border-white/25 px-4 py-0.5 text-left whitespace-nowrap transition-colors hover:bg-white/8 focus-visible:outline-white first:border-l-0 2xl:px-5 ${
      active ? "text-[#FFBC38]" : "text-[#F9F6EC]"
    }`;

  return (
    <div
      className={`${gfnFont.variable} ${styles.page} flex min-h-dvh flex-col bg-[#F9F6EC] font-[family-name:var(--font-gfn)] text-[#13261E] antialiased`}
    >
      <a
        href="#noi-dung"
        className="sr-only bg-[#F9F6EC] px-4 py-2 font-medium text-[#054447] focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Bỏ qua tới nội dung chính
      </a>

      {/* Header đồng bộ 100% chiều cao & phong cách với trang chủ (SiteHeader) */}
      <header className="sticky top-0 z-40 w-full shadow-md">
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
          </div>
        </div>

        <div className="border-b border-white/10 bg-[#0E5B60]">
          <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-6 sm:py-2.5 lg:px-12">
            <Link
              prefetch={false}
              href="/"
              aria-label="FoodSave – Trang chủ"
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

            <nav aria-label="Điều hướng chính" className="hidden items-stretch xl:flex">
              {mainNav.map((item) => {
                const labelEl = (
                  <>
                    <span
                      className={`text-[11px] leading-tight font-medium ${
                        item.current ? "text-[#FFBC38]/90" : "text-[#F9F6EC]/80"
                      }`}
                    >
                      {item.lead}
                    </span>
                    <span
                      className={`text-[13px] leading-tight font-extrabold tracking-[0.04em] uppercase 2xl:text-[14px] ${
                        item.current
                          ? "text-[#FFBC38] underline decoration-2 underline-offset-4"
                          : "text-[#F9F6EC]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </>
                );

                if (item.action === "donate") {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => openDonateModal(200_000)}
                      className={navItemCls(false)}
                    >
                      {labelEl}
                    </button>
                  );
                }

                if (onSelectSection && item.sectionTarget) {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      aria-current={item.current ? "page" : undefined}
                      onClick={() => onSelectSection(item.sectionTarget!)}
                      className={navItemCls(item.current)}
                    >
                      {labelEl}
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.label}
                    prefetch={false}
                    href={item.href || "/"}
                    aria-current={item.current ? "page" : undefined}
                    className={navItemCls(item.current)}
                  >
                    {labelEl}
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              {viewer?.workspaceShortcut ? (
                <Link
                  prefetch={false}
                  href={viewer.workspaceShortcut.href}
                  title={viewer.fullName}
                  className="hidden min-h-10 shrink-0 items-center gap-1.5 border border-white/25 bg-white/10 px-3 text-[13px] font-bold whitespace-nowrap text-[#F9F6EC] transition-colors hover:bg-white/20 md:inline-flex"
                >
                  <LayoutDashboard className="size-4 text-[#FFBC38]" aria-hidden />
                  <span>{viewer.portalLabel}</span>
                </Link>
              ) : null}

              {onSignOut ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="hidden min-h-10 shrink-0 cursor-pointer items-center gap-1.5 px-3.5 text-[14px] font-bold whitespace-nowrap text-[#F9F6EC] transition-colors hover:bg-white/10 sm:inline-flex"
                >
                  <LogOut className="size-4" aria-hidden />
                  <span>Đăng xuất</span>
                </button>
              ) : viewer ? (
                <form action={signOut} className="hidden sm:block">
                  <button
                    type="submit"
                    className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 px-3.5 text-[14px] font-bold whitespace-nowrap text-[#F9F6EC] transition-colors hover:bg-white/10"
                  >
                    <LogOut className="size-4" aria-hidden />
                    <span>Đăng xuất</span>
                  </button>
                </form>
              ) : (
                <Link
                  prefetch={false}
                  href={MARKET_LOGIN}
                  aria-label="Đăng nhập"
                  className="hidden min-h-10 shrink-0 items-center gap-1.5 px-3.5 text-[14px] font-bold whitespace-nowrap text-[#F9F6EC] transition-colors hover:bg-white/10 sm:inline-flex"
                >
                  <LogIn className="size-4" aria-hidden />
                  <span>Đăng nhập</span>
                </Link>
              )}

              {/* Góp quỹ mở modal trực tiếp — KHÔNG cần đăng nhập hay đăng ký */}
              <button
                type="button"
                onClick={() => openDonateModal(200_000)}
                className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center bg-[#FFBC38] px-2.5 text-[11.5px] font-extrabold tracking-[0.04em] whitespace-nowrap text-[#13261E] uppercase shadow-sm transition-[background-color,transform] duration-150 hover:bg-[#ffd066] active:scale-[0.97] sm:min-h-10 sm:px-6 sm:text-[14px] sm:tracking-[0.07em]"
              >
                Góp quỹ
              </button>

              <button
                type="button"
                onClick={() => setMobileNavOpen((prev) => !prev)}
                aria-expanded={mobileNavOpen}
                aria-controls="subpage-mobile-menu"
                aria-label={mobileNavOpen ? "Đóng menu" : "Mở menu điều hướng"}
                className="inline-flex min-h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center border border-white/25 text-[#F9F6EC] transition-colors hover:bg-white/10 xl:hidden"
              >
                {mobileNavOpen ? (
                  <X className="size-5" aria-hidden />
                ) : (
                  <Menu className="size-5" aria-hidden />
                )}
              </button>
            </div>
          </div>

          {mobileNavOpen && (
            <nav
              id="subpage-mobile-menu"
              aria-label="Menu di động"
              className="border-t border-white/15 bg-[#054447] px-4 py-3 xl:hidden"
            >
              <div className="mx-auto flex max-w-[1680px] flex-col">
                {mainNav.map((item) =>
                  item.action === "donate" ? (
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
                  ) : onSelectSection && item.sectionTarget ? (
                    <button
                      key={item.label}
                      type="button"
                      aria-current={item.current ? "page" : undefined}
                      onClick={() => {
                        setMobileNavOpen(false);
                        onSelectSection(item.sectionTarget!);
                      }}
                      className={`flex min-h-11 w-full cursor-pointer items-center justify-between border-b border-white/10 py-2 text-left text-[14px] font-bold hover:text-[#FFBC38] ${
                        item.current ? "text-[#FFBC38]" : "text-[#F9F6EC]"
                      }`}
                    >
                      <span>
                        <span className="mr-1.5 font-normal text-[#F9F6EC]/75">{item.lead}</span>
                        <span className="uppercase">{item.label}</span>
                      </span>
                    </button>
                  ) : (
                    <Link
                      key={item.label}
                      prefetch={false}
                      href={item.href || "/"}
                      aria-current={item.current ? "page" : undefined}
                      onClick={() => setMobileNavOpen(false)}
                      className={`flex min-h-11 items-center justify-between border-b border-white/10 py-2 text-[14px] font-bold hover:text-[#FFBC38] ${
                        item.current ? "text-[#FFBC38]" : "text-[#F9F6EC]"
                      }`}
                    >
                      <span>
                        <span className="mr-1.5 font-normal text-[#F9F6EC]/75">{item.lead}</span>
                        <span className="uppercase">{item.label}</span>
                      </span>
                    </Link>
                  ),
                )}

                {viewer?.workspaceShortcut ? (
                  <Link
                    prefetch={false}
                    href={viewer.workspaceShortcut.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="mt-2.5 inline-flex min-h-11 items-center justify-center gap-2 border border-white/25 bg-white/10 px-3 text-[13.5px] font-bold text-[#F9F6EC] hover:bg-white/20 md:hidden"
                  >
                    <LayoutDashboard className="size-4 text-[#FFBC38]" aria-hidden />
                    <span>{viewer.portalLabel}</span>
                  </Link>
                ) : null}

                {onSignOut ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      void onSignOut();
                    }}
                    className="mt-2 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 border border-white/25 px-3 text-[13.5px] font-semibold text-[#F9F6EC]/90 hover:bg-white/10 sm:hidden"
                  >
                    <LogOut className="size-4" aria-hidden />
                    <span>Đăng xuất</span>
                  </button>
                ) : viewer ? (
                  <form action={signOut} className="mt-2 sm:hidden">
                    <button
                      type="submit"
                      className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 border border-white/25 px-3 text-[13.5px] font-semibold text-[#F9F6EC]/90 hover:bg-white/10"
                    >
                      <LogOut className="size-4" aria-hidden />
                      <span>Đăng xuất</span>
                    </button>
                  </form>
                ) : (
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:hidden">
                    <Link
                      prefetch={false}
                      href={MARKET_LOGIN}
                      onClick={() => setMobileNavOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 border border-white/30 bg-white/10 px-3 text-[13.5px] font-bold text-[#F9F6EC] hover:bg-white/20"
                    >
                      <LogIn className="size-4 text-[#FFBC38]" aria-hidden />
                      <span>Đăng nhập</span>
                    </Link>
                    <Link
                      prefetch={false}
                      href="/register"
                      onClick={() => setMobileNavOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center bg-[#FFBC38] px-3 text-[13.5px] font-extrabold text-[#13261E] hover:bg-[#ffd066]"
                    >
                      Đăng ký
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          )}
        </div>
        <ScrollProgressBar />
      </header>

      {children}

      {/* Footer đồng bộ 100% với trang chủ (#2D2D2D) */}
      <footer className="bg-[#2D2D2D] text-[#F9F6EC]">
        <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-10 px-6 py-16 sm:px-10 lg:px-14">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="flex flex-col items-start gap-4 md:col-span-5">
              <Link href="/" aria-label="Về đầu trang FoodSave" className="inline-flex items-center gap-2.5">
                <Logo variant="mark" tone="white" decorative className="size-10" />
                <span className="text-[26px] font-extrabold tracking-[-0.03em] text-[#F9F6EC]">
                  Food<span className="text-[#FFBC38]">Save</span>
                </span>
              </Link>
              <p className="max-w-md text-[15px] leading-[1.6] text-[#F9F6EC]/80">
                Giải cứu suất ngon cuối ngày và vận hành Quỹ Suất treo 0đ minh bạch tại Việt Nam.
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#FFBC38] underline-offset-4 hover:underline"
              >
                <Mail className="size-4" aria-hidden />
                {SUPPORT_EMAIL}
              </a>
              <button
                type="button"
                onClick={() => openDonateModal(200_000)}
                className="mt-1 inline-flex min-h-11 cursor-pointer items-center justify-center bg-[#FFBC38] px-6 text-[13px] font-extrabold tracking-[0.07em] text-[#13261E] uppercase transition-colors hover:bg-[#ffd066]"
              >
                Góp Quỹ Suất treo
              </button>
            </div>

            <nav aria-label="Khám phá FoodSave" className="flex flex-col gap-1.5 md:col-span-3">
              <h2 className="mb-1 text-xs font-bold tracking-[0.09em] text-[#F9F6EC]/55 uppercase">
                Khám phá
              </h2>
              <Link
                prefetch={false}
                href={MARKET_PATH}
                className="py-1 text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Suất cuối ngày
              </Link>
              <Link
                prefetch={false}
                href={MARKET_SUPPORT_PATH}
                className="py-1 text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Nhận suất treo 0đ
              </Link>
              <button
                type="button"
                onClick={() => openDonateModal(200_000)}
                className="cursor-pointer py-1 text-left text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Quỹ Suất treo (không cần đăng nhập)
              </button>
              <Link
                prefetch={false}
                href="/register?tab=partner"
                className="py-1 text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Đăng ký đối tác
              </Link>
            </nav>

            <nav aria-label="Thông tin FoodSave" className="flex flex-col gap-1.5 md:col-span-4">
              <h2 className="mb-1 text-xs font-bold tracking-[0.09em] text-[#F9F6EC]/55 uppercase">
                Thông tin & Pháp lý
              </h2>
              <Link
                prefetch={false}
                href="/#cach-hoat-dong"
                className="py-1 text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Cách thức hoạt động
              </Link>
              <Link
                prefetch={false}
                href="/terms"
                className="py-1 text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Điều khoản dịch vụ
              </Link>
              <Link
                prefetch={false}
                href="/privacy"
                className="py-1 text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Chính sách bảo mật
              </Link>
              <Link
                prefetch={false}
                href="/credits"
                className="py-1 text-[15px] text-[#F9F6EC]/80 hover:text-[#FFBC38]"
              >
                Nguồn ảnh
              </Link>
            </nav>
          </div>

          <div className="border-t border-white/15 pt-5 text-xs text-[#F9F6EC]/60">
            © 2026 FoodSave Vietnam · Giải cứu thực phẩm, minh bạch đến từng suất ăn.
          </div>
        </div>
      </footer>

      <DonateModal />
    </div>
  );
}

export function SavedMealFrame(props: SavedMealFrameProps): ReactElement {
  return (
    <LandingProvider>
      <SavedMealFrameInner {...props} />
    </LandingProvider>
  );
}
