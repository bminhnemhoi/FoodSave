import { describe, expect, it } from "vitest";

import type { Membership } from "./portal";
import { resolveDefaultHome, resolveWorkspaceShortcut } from "./resolve-home";

function makeMembership(
  orgId: string,
  kind: "store" | "charity",
  role: Membership["role"],
  status: Membership["org"]["status"] = "approved",
): Membership {
  return {
    orgId,
    role,
    org: {
      id: orgId,
      kind,
      name: `Đơn vị ${orgId}`,
      status,
      isDemo: false,
      rejectionReason: null,
    },
  };
}

describe("resolveDefaultHome", () => {
  it("đưa Admin thẳng về /admin", () => {
    const res = resolveDefaultHome({ platformRole: "admin", activeOrgId: null, memberships: [] });
    expect(res).toEqual({ href: "/admin", label: "Cổng Quản trị", kind: "admin" });
  });

  it("đưa người dùng cá nhân thẳng về /suat-cuoi-ngay", () => {
    const res = resolveDefaultHome({ platformRole: "user", activeOrgId: null, memberships: [] });
    expect(res).toEqual({ href: "/suat-cuoi-ngay", label: "Suất cuối ngày", kind: "market" });
  });

  it("đưa cửa hàng đã duyệt về /store và ưu tiên activeOrgId", () => {
    const store = makeMembership("s1", "store", "owner", "approved");
    const charity = makeMembership("c1", "charity", "owner", "approved");
    expect(
      resolveDefaultHome({ platformRole: "user", activeOrgId: "c1", memberships: [store, charity] }),
    ).toEqual({ href: "/charity", label: "Cổng Tổ chức", kind: "charity" });

    expect(
      resolveDefaultHome({ platformRole: "user", activeOrgId: null, memberships: [charity, store] }),
    ).toEqual({ href: "/store", label: "Cổng Cửa hàng", kind: "store" });
  });

  it("đưa tình nguyện viên về /volunteer", () => {
    const vol = makeMembership("c1", "charity", "volunteer", "approved");
    expect(resolveDefaultHome({ platformRole: "user", activeOrgId: null, memberships: [vol] })).toEqual({
      href: "/volunteer",
      label: "Cổng Tình nguyện viên",
      kind: "volunteer",
    });
  });

  it("đưa hồ sơ chờ duyệt về /onboarding/status", () => {
    const pending = makeMembership("s2", "store", "owner", "submitted");
    expect(resolveDefaultHome({ platformRole: "user", activeOrgId: null, memberships: [pending] })).toEqual({
      href: "/onboarding/status?org=s2",
      label: "Theo dõi hồ sơ",
      kind: "pending",
    });
  });

  it("resolveWorkspaceShortcut trả lối tắt đúng cổng quản lý từ chợ suất ăn", () => {
    expect(resolveWorkspaceShortcut({ platformRole: "admin", activeOrgId: null, memberships: [] })).toEqual({
      href: "/admin/market",
      label: "Mở cổng Quản trị",
    });

    expect(
      resolveWorkspaceShortcut({
        platformRole: "user",
        activeOrgId: null,
        memberships: [makeMembership("s1", "store", "owner")],
      }),
    ).toEqual({ href: "/store/meals", label: "Mở cổng Cửa hàng", orgKind: "store" });

    expect(
      resolveWorkspaceShortcut({
        platformRole: "user",
        activeOrgId: null,
        memberships: [makeMembership("c1", "charity", "manager")],
      }),
    ).toEqual({ href: "/charity/beneficiaries", label: "Mở cổng Tổ chức", orgKind: "charity" });

    expect(resolveWorkspaceShortcut({ platformRole: "user", activeOrgId: null, memberships: [] })).toBeNull();
  });
});
