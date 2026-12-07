import type { Metadata } from "next";
import type { ReactElement } from "react";
import { redirect } from "next/navigation";

import { SavedMealFrame } from "@/components/brand/saved-meal-frame";
import styles from "@/components/brand/saved-meal-pages.module.css";
import { MarketApp } from "@/features/market/app";
import { MARKET_ADMIN_PATH, MARKET_PATH } from "@/features/market/links";
import { dashboard, type Market } from "@/features/market/types";
import { getHeaderViewer } from "@/server/auth/header-viewer";
import { createClient } from "@/server/db/supabase";

import "@/features/meal-demo/meals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Suất cuối ngày",
  description: "Tìm món còn trong ngày, đặt giá giảm và nhận món tại quán cùng FoodSave.",
  robots: { index: false, follow: false },
};

async function loadMarket(): Promise<{ initial: Market; serverNow: number } | null> {
  const client = await createClient();
  const { data, error } = await client.rpc("meal_dashboard");
  const result = dashboard.safeParse(data);
  if (error || !result.success) {
    console.error("Không tải được chợ suất ăn FoodSave", error?.code || "invalid_dashboard");
    return null;
  }
  return { initial: result.data, serverNow: Date.now() };
}

export default async function MarketPage({
  searchParams,
}: PageProps<"/suat-cuoi-ngay">): Promise<ReactElement> {
  const [{ muc, mon, chon }, market, viewer] = await Promise.all([
    searchParams,
    loadMarket(),
    getHeaderViewer(),
  ]);
  if (muc === "quan-tri") {
    redirect(
      market?.initial.admin_mfa_required
        ? `/admin/mfa?next=${encodeURIComponent(MARKET_ADMIN_PATH)}`
        : MARKET_ADMIN_PATH,
    );
  }
  const initialView =
    muc === "suat-treo"
      ? "Suất treo 0đ"
      : muc === "ho-so"
        ? "Hồ sơ"
        : muc === "quy"
          ? "Khám phá"
          : undefined;
  const initialMealId = typeof mon === "string" && mon.length > 0 ? mon : undefined;
  const autoBuyerMode = chon === "buyer";

  if (!market) {
    return (
      <SavedMealFrame section="market" viewer={viewer}>
        <main id="noi-dung" tabIndex={-1} className={styles.container}>
          <section className={styles.panel} id={muc === "quy" ? "quy-suat-treo" : undefined}>
            <h1 className={styles.title}>{muc === "quy" ? "Quỹ Suất treo" : "Suất cuối ngày"}</h1>
            <p className={styles.lead} role="status">
              Chợ suất ăn tạm thời chưa tải được. Bạn có thể thử lại sau.
            </p>
            <form
              className={styles.form}
              action={muc === "quy" ? MARKET_PATH + "#quy-suat-treo" : MARKET_PATH}
              method="get"
            >
              {(muc === "quy" || muc === "ho-so" || muc === "suat-treo") && (
                <input type="hidden" name="muc" value={muc} />
              )}
              <button type="submit">Tải lại trang</button>
            </form>
          </section>
        </main>
      </SavedMealFrame>
    );
  }

  return (
    <MarketApp
      key={`${initialView ?? ""}-${initialMealId ?? ""}`}
      {...market}
      viewer={viewer}
      initialView={initialView}
      initialMealId={initialMealId}
      autoBuyerMode={autoBuyerMode}
    />
  );
}
