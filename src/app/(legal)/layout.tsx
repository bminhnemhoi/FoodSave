import Link from "next/link";

import { gfnFont } from "@/components/brand/fonts";
import { Logo } from "@/components/brand/logo";
import { MARKET_FUND_PATH, MARKET_PATH } from "@/features/market/links";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${gfnFont.variable} flex min-h-dvh flex-col bg-[#F9F6EC] font-[family-name:var(--font-gfn)] text-[#13261E] antialiased`}
    >
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0E5B60] text-[#F9F6EC] shadow-sm">
        <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8 lg:px-12">
          <Link href="/" aria-label="FoodSave" className="inline-flex items-center gap-2.5">
            <Logo variant="mark" tone="white" decorative className="size-10" />
            <span className="text-[24px] font-extrabold tracking-[-0.03em] text-[#F9F6EC]">
              Food<span className="text-[#FFBC38]">Save</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href={MARKET_PATH}
              className="hidden px-3 py-2 text-xs font-extrabold tracking-[0.06em] uppercase hover:text-[#FFBC38] sm:inline-flex"
            >
              Suất cuối ngày
            </Link>
            <Link
              href={MARKET_FUND_PATH}
              className="inline-flex min-h-10 items-center bg-[#FFBC38] px-5 text-xs font-extrabold tracking-[0.06em] text-[#13261E] uppercase hover:bg-[#ffd066]"
            >
              Góp quỹ
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[920px] flex-1 px-5 py-12 sm:px-8">
        <article className="flex flex-col gap-4 border border-[#E4DEC9] bg-white p-7 leading-7 shadow-sm sm:p-10 [&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:text-[#054447] [&_h2]:mt-5 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#0E5B60]">
          {children}
        </article>
      </main>

      <footer className="bg-[#2D2D2D] py-8 text-center text-xs text-[#F9F6EC]/70">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-center gap-5 px-5">
          <span>© 2026 FoodSave Vietnam</span>
          <Link href="/" className="hover:text-[#FFBC38] hover:underline">
            Trang chủ
          </Link>
          <Link href="/terms" className="hover:text-[#FFBC38] hover:underline">
            Điều khoản
          </Link>
          <Link href="/privacy" className="hover:text-[#FFBC38] hover:underline">
            Bảo mật
          </Link>
          <Link href="/credits" className="hover:text-[#FFBC38] hover:underline">
            Nguồn ảnh
          </Link>
        </div>
      </footer>
    </div>
  );
}
