import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PortalMarketWorkspace } from "@/features/market/portal-market-workspace";
import { dashboard } from "@/features/market/types";
import { requireAdmin } from "@/server/auth/guards";
import { createClient } from "@/server/db/supabase";

import "@/features/meal-demo/meals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Quỹ & Suất ăn — Admin" };

async function loadSnapshot() {
  const client = await createClient();
  const { data, error } = await client.rpc("meal_dashboard");
  const parsed = dashboard.safeParse(data);
  if (error || !parsed.success) return null;
  return { initial: parsed.data, serverNow: Date.now() };
}

export default async function AdminMarketPage() {
  await requireAdmin();
  const snapshot = await loadSnapshot();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quỹ Suất treo & Chợ Suất cuối ngày"
        description="Duyệt mã suất treo 0đ (hiệu lực 3 tháng), quản lý Quỹ Suất treo, đối soát SePay, duyệt rút tiền 2 bước và cấu hình hệ thống."
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Quỹ & Suất ăn" }]}
      />
      {!snapshot ? (
        <p role="status" className="rounded-lg border bg-surface p-5 text-sm text-ink-muted">
          Tạm thời chưa tải được dữ liệu điều hành chợ suất ăn. Vui lòng tải lại trang.
        </p>
      ) : (
        <PortalMarketWorkspace initial={snapshot.initial} serverNow={snapshot.serverNow} mode="admin" />
      )}
    </div>
  );
}
