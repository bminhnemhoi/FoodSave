import "server-only";

import { cache } from "react";

import type { Membership } from "@/core/access/portal";
import {
  resolveDefaultHome,
  resolveWorkspaceShortcut,
  type HeaderViewer,
} from "@/core/access/resolve-home";
import { createClient } from "@/server/db/supabase";

import { getUser } from "./session";

export type { HeaderViewer };

/**
 * Tải thông tin ngắn gọn của người đang đăng nhập cho Header công khai & điều hướng sau đăng nhập.
 * Trả `null` khi chưa đăng nhập (không redirect).
 */
export const getHeaderViewer = cache(async (): Promise<HeaderViewer | null> => {
  const user = await getUser();
  if (!user) return null;

  const supabase = await createClient();
  const [profileRes, membersRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, email, platform_role, active_org_id")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("org_members")
      .select("org_id, role, organizations!inner(id, kind, name, status, is_demo, rejection_reason)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: true }),
  ]);

  const p = profileRes.data;
  const memberships: Membership[] = (membersRes.data ?? []).map((row) => ({
    orgId: row.org_id,
    role: row.role,
    org: {
      id: row.organizations.id,
      kind: row.organizations.kind,
      name: row.organizations.name,
      status: row.organizations.status,
      isDemo: row.organizations.is_demo,
      rejectionReason: row.organizations.rejection_reason,
    },
  }));

  const input = {
    platformRole: (p?.platform_role === "admin" ? "admin" : "user") as "user" | "admin",
    activeOrgId: p?.active_org_id ?? null,
    memberships,
  };
  const home = resolveDefaultHome(input);
  const shortcut = resolveWorkspaceShortcut(input);

  return {
    fullName: p?.full_name?.trim() || p?.email || user.email || "Tài khoản",
    portalHref: home.href,
    portalLabel: home.label,
    workspaceShortcut: shortcut ? { href: shortcut.href, label: shortcut.label } : null,
  };
});

/** Trả đường dẫn mặc định sau đăng nhập cho phiên hiện tại (fallback `/suat-cuoi-ngay`). */
export async function getDefaultHomeForCurrentUser(): Promise<string> {
  const viewer = await getHeaderViewer();
  return viewer?.portalHref ?? "/suat-cuoi-ngay";
}
