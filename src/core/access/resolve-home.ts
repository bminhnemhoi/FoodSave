import type { Membership, OrgKind } from "./portal";

export type HeaderViewer = {
  fullName: string;
  portalHref: string;
  portalLabel: string;
  workspaceShortcut: { href: string; label: string } | null;
};

export type DefaultHomeInput = {
  platformRole: "user" | "admin";
  activeOrgId: string | null;
  memberships: readonly Membership[];
};

export type ResolvedHome = {
  href: string;
  label: string;
  kind: "admin" | "store" | "charity" | "volunteer" | "pending" | "market";
};

function portalHrefForMembership(m: Membership): ResolvedHome {
  if (m.role === "volunteer" && m.org.kind === "charity") {
    return { href: "/volunteer", label: "Cổng Tình nguyện viên", kind: "volunteer" };
  }
  if (m.org.kind === "store") {
    return { href: "/store", label: "Cổng Cửa hàng", kind: "store" };
  }
  return { href: "/charity", label: "Cổng Tổ chức", kind: "charity" };
}

/**
 * Quyết định điểm đến mặc định sau đăng nhập / khi bấm "Trang của tôi":
 * 1. Quản trị viên hệ thống ⇒ /admin
 * 2. Thành viên của tổ chức đã duyệt (ưu tiên active_org_id, sau đó store → charity → volunteer)
 * 3. Hồ sơ đối tác đang chờ duyệt / cần bổ sung ⇒ /onboarding/status?org=...
 * 4. Người dùng cá nhân (Người mua / Người nhận hỗ trợ 0đ) ⇒ /suat-cuoi-ngay
 */
export function resolveDefaultHome(input: DefaultHomeInput): ResolvedHome {
  if (input.platformRole === "admin") {
    return { href: "/admin", label: "Cổng Quản trị", kind: "admin" };
  }

  const approved = input.memberships.filter((m) => m.org.status === "approved");
  if (approved.length > 0) {
    const preferred =
      approved.find((m) => m.orgId === input.activeOrgId) ??
      approved.find((m) => m.org.kind === "store" && m.role !== "volunteer") ??
      approved.find((m) => m.org.kind === "charity" && m.role !== "volunteer") ??
      approved[0]!;
    return portalHrefForMembership(preferred);
  }

  const pending = input.memberships.find(
    (m) => m.org.status !== "closed" && m.org.status !== "rejected",
  );
  if (pending) {
    return {
      href: `/onboarding/status?org=${encodeURIComponent(pending.orgId)}`,
      label: "Theo dõi hồ sơ",
      kind: "pending",
    };
  }

  return { href: "/suat-cuoi-ngay", label: "Suất cuối ngày", kind: "market" };
}

/** Nút nhảy nhanh từ chợ /suat-cuoi-ngay về đúng trang quản lý của đối tác/admin (nếu có). */
export function resolveWorkspaceShortcut(
  input: DefaultHomeInput,
): { href: string; label: string; orgKind?: OrgKind } | null {
  if (input.platformRole === "admin") {
    return { href: "/admin/market", label: "Mở cổng Quản trị" };
  }
  const approved = input.memberships.filter((m) => m.org.status === "approved");
  if (approved.length === 0) return null;

  const preferred =
    approved.find((m) => m.orgId === input.activeOrgId) ??
    approved.find((m) => m.org.kind === "store" && m.role !== "volunteer") ??
    approved.find((m) => m.org.kind === "charity" && m.role !== "volunteer") ??
    approved[0]!;

  if (preferred.role === "volunteer" && preferred.org.kind === "charity") {
    return { href: "/volunteer", label: "Mở cổng Tình nguyện viên" };
  }
  if (preferred.org.kind === "store") {
    return { href: "/store/meals", label: "Mở cổng Cửa hàng", orgKind: "store" };
  }
  return { href: "/charity/beneficiaries", label: "Mở cổng Tổ chức", orgKind: "charity" };
}
