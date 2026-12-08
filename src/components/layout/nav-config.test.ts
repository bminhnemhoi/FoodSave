import { describe, expect, it } from "vitest";

import { findNavItem, isNavActive, PORTAL_NAV, visibleNavItems } from "./nav-config";

describe("nav-config", () => {
  it("mỗi cổng có mục đúng tiền tố route và không trùng href", () => {
    for (const [role, nav] of Object.entries(PORTAL_NAV)) {
      const hrefs = nav.items.map((i) => i.href);
      expect(new Set(hrefs).size, role).toBe(hrefs.length);
      for (const href of hrefs) expect(href.startsWith(`/${role}`), href).toBe(true);
    }
  });

  it("bottom tab tối đa 4 mục, đều có trong danh sách hiển thị (không chứa mục P4)", () => {
    for (const [role, nav] of Object.entries(PORTAL_NAV)) {
      const visible = visibleNavItems(role as keyof typeof PORTAL_NAV);
      expect(nav.mobileTabs.length).toBeLessThanOrEqual(4);
      for (const href of nav.mobileTabs)
        expect(
          visible.some((i) => i.href === href),
          href,
        ).toBe(true);
    }
  });

  it("đủ các mục theo yêu cầu shell và hợp nhất Suất cuối ngày / Suất treo / Quỹ", () => {
    expect(visibleNavItems("store").map((i) => i.label)).toEqual([
      "Tổng quan",
      "Suất cuối ngày",
      "Lô tặng",
      "Nhu cầu gần bạn",
      "Bàn giao",
      "Cài đặt",
    ]);
    expect(visibleNavItems("charity").map((i) => i.label)).toEqual([
      "Tổng quan",
      "Kho tặng",
      "Suất treo 0đ",
      "Nhu cầu",
      "Chuyến lấy hàng",
      "Tình nguyện viên",
      "Cài đặt",
    ]);
    expect(visibleNavItems("admin").map((i) => i.href)).toContain("/admin/reviews");
    expect(visibleNavItems("admin").map((i) => i.href)).toContain("/admin/market");
    expect(visibleNavItems("admin").every((i) => !i.phase)).toBe(true);
    expect(PORTAL_NAV.volunteer.items.map((i) => i.label)).toEqual(["Hôm nay", "Chuyến", "Tài khoản"]);
  });

  it("isNavActive: trang đầu khớp chính xác, trang con khớp theo tiền tố", () => {
    const home = findNavItem("store", "/store");
    const inventory = findNavItem("store", "/store/inventory");
    expect(isNavActive(home, "/store", "/store")).toBe(true);
    expect(isNavActive(home, "/store/inventory", "/store")).toBe(false);
    expect(isNavActive(inventory, "/store/inventory", "/store")).toBe(true);
    expect(isNavActive(inventory, "/store/inventory/new", "/store")).toBe(true);
    expect(isNavActive(inventory, "/store/inventory-old", "/store")).toBe(false);
  });

  it("findNavItem báo lỗi khi route không có trong nav", () => {
    expect(() => findNavItem("admin", "/admin/khong-co")).toThrow();
  });
});
