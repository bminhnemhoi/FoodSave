import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { PortalMarketWorkspace } from "@/features/market/portal-market-workspace";
import { dashboard } from "@/features/market/types";
import { requirePortal } from "@/server/auth/guards";
import { createClient } from "@/server/db/supabase";

import "@/features/meal-demo/meals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Suất cuối ngày — Cửa hàng" };

async function loadSnapshot() {
  const client = await createClient();
  const { data, error } = await client.rpc("meal_dashboard");
  const parsed = dashboard.safeParse(data);
  if (error || !parsed.success) return null;
  return { initial: parsed.data, serverNow: Date.now() };
}

export default async function StoreMealsPage() {
  const [{ membership }, snapshot] = await Promise.all([requirePortal("store"), loadSnapshot()]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Suất cuối ngày & Suất treo"
        description="Đăng món dư cuối ngày giảm 50%, phân bổ suất treo 0đ, quét QR giao suất và quản lý ví rút tiền."
        breadcrumb={[{ label: "Tổng quan", href: "/store" }, { label: "Suất cuối ngày" }]}
      />
      {!snapshot ? (
        <p role="status" className="rounded-lg border bg-surface p-5 text-sm text-ink-muted">
          Tạm thời chưa tải được dữ liệu suất cuối ngày. Vui lòng tải lại trang.
        </p>
      ) : (
        <PortalMarketWorkspace
          initial={snapshot.initial}
          serverNow={snapshot.serverNow}
          mode="store"
          orgId={membership.orgId}
        />
      )}
    </div>
  );
}
