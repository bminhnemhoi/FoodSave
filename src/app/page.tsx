import type { Metadata } from "next";

import { gfnFont } from "@/components/brand/fonts";
import { CommunityApproach } from "@/components/brand/landing/community-approach";
import { DonateModal } from "@/components/brand/landing/donate-modal";
import { FaqSection } from "@/components/brand/landing/faq";
import { Hero } from "@/components/brand/landing/hero";
import { LandingProvider } from "@/components/brand/landing/landing-context";
import { SmoothWheelScroll } from "@/components/brand/landing/motion-primitives";
import { PublicMarketSection } from "@/components/brand/landing/public-market-section";
import { SiteFooter, SiteHeader } from "@/components/brand/landing/site-chrome";
import { getHeaderViewer } from "@/server/auth/header-viewer";

export const metadata: Metadata = {
  title: "FoodSave — Cứu thực phẩm, minh bạch đến từng suất ăn",
  description:
    "Mua suất ngon cuối ngày giảm 50% từ quán ăn gần bạn, đồng thời góp vào Quỹ Suất treo 0đ minh bạch cho người cần.",
};

/**
 * Trang chủ công khai FoodSave:
 * - Giao diện, màu sắc, font chữ Montserrat, toàn chiều ngang, ảnh thực phẩm cắt nền & Modal quyên góp chuẩn foodbanking.org/vi
 * - Cuộn mượt quán tính (SmoothWheelScroll) & số liệu tăng dần từ 0 (CountUpNumber) chuẩn foodbankvietnam.com
 * - Chuyển đổi song ngữ Tiếng Việt / English trực tiếp trên thanh đầu trang
 */
export default async function HomePage() {
  const viewer = await getHeaderViewer();
  return (
    <LandingProvider>
      <div
        className={`${gfnFont.variable} flex min-h-dvh flex-col bg-[#F9F6EC] font-[family-name:var(--font-gfn)] text-[#13261E] antialiased`}
      >
        <SmoothWheelScroll />
        <SiteHeader viewer={viewer} />
        <main id="noi-dung" className="flex flex-1 flex-col overflow-x-clip">
          <Hero />
          <CommunityApproach />
          <PublicMarketSection />
          <FaqSection />
        </main>
        <SiteFooter />
        <DonateModal />
      </div>
    </LandingProvider>
  );
}
