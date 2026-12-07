import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PortalMarketWorkspace } from "@/features/market/portal-market-workspace";
import { dashboard } from "@/features/market/types";
import { requirePortal } from "@/server/auth/guards";
import { createClient } from "@/server/db/supabase";

import "@/features/meal-demo/meals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Suất treo 0đ — Tổ chức" };

async function loadSnapshot() {
  const client = await createClient();
  const { data, error } = await client.rpc("meal_dashboard");
  const parsed = dashboard.safeParse(data);
  if (error || !parsed.success) return null;
  return { initial: parsed.data, serverNow: Date.now() };
}

export default async function CharityBeneficiariesPage() {
  const [{ membership }, snapshot] = await Promise.all([requirePortal("charity"), loadSnapshot()]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý Suất treo 0đ"
        description="Thêm người được giới thiệu bằng thông tin tối thiểu, xem/in thẻ mã cá nhân, gia hạn hoặc thu hồi mã."
        breadcrumb={[{ label: "Tổng quan", href: "/charity" }, { label: "Suất treo 0đ" }]}
      />
      {!snapshot ? (
        <p role="status" className="rounded-lg border bg-surface p-5 text-sm text-ink-muted">
          Tạm thời chưa tải được danh sách người nhận hỗ trợ. Vui lòng tải lại trang.
        </p>
      ) : (
        <PortalMarketWorkspace
          initial={snapshot.initial}
          serverNow={snapshot.serverNow}
          mode="charity"
          orgId={membership.orgId}
        />
      )}
    </div>
  );
}
