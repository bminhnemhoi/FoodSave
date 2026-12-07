"use server";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { safeNextPath, toFieldErrors, type FormState } from "@/features/auth/schemas";
import { clientEnv } from "@/lib/env.client";
import { requireAdmin } from "@/server/auth/guards";
import { createClient, createServiceClient } from "@/server/db/supabase";
import { serverEnv } from "@/server/env";
import { getEmailProvider } from "@/server/providers/notify";

const partnerApplySchema = z.object({
  kind: z.enum(["store", "charity"]),
  name: z.string().trim().min(2, { error: "Nhập tên đơn vị từ 2 ký tự trở lên." }).max(160),
  email: z.email({ error: "Email không hợp lệ." }).trim().toLowerCase().max(254),
  phone: z
    .string()
    .trim()
    .min(9, { error: "Nhập số điện thoại liên hệ hợp lệ (từ 9 chữ số)." })
    .max(30),
  address: z.string().trim().min(5, { error: "Nhập địa chỉ hoặc khu vực hoạt động." }).max(300),
  note: z.string().trim().max(500).optional().default(""),
});

function redirectWithMessage(target: string, message: string): never {
  const safeTarget = safeNextPath(target, "/doi-tac");
  const sep = safeTarget.includes("?") ? "&" : "?";
  redirect(`${safeTarget}${sep}message=${encodeURIComponent(message)}`);
}

const back = (message: string): never => redirectWithMessage("/doi-tac", message);

async function persistPartnerApplication(data: z.infer<typeof partnerApplySchema>) {
  const db = createServiceClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] || "local";
  const hash = createHmac("sha256", serverEnv.IP_HASH_SECRET || serverEnv.SUPABASE_SERVICE_ROLE_KEY)
    .update(ip)
    .digest("hex");
  const limit = await db.rpc("consume_rate_limit", {
    p_key: "partner:ip:" + hash,
    p_limit: 8,
    p_window: "1 hour",
  });
  if (!limit.data) return { ok: false as const, message: "Bạn gửi quá nhiều lần. Vui lòng thử lại sau." };
  const { error } = await db.rpc("meal_apply", {
    kind: data.kind,
    name: data.name,
    email: data.email,
    phone: data.phone,
    address: data.address,
    note: data.note,
  });
  if (error) return { ok: false as const, message: "Chưa gửi được hồ sơ. Vui lòng kiểm tra lại thông tin." };
  return {
    ok: true as const,
    message:
      "Đã tiếp nhận hồ sơ đối tác! Quản trị viên FoodSave sẽ rà soát và gửi liên kết kích hoạt tài khoản tới email của bạn.",
  };
}

/** Form state action dùng chung cho `/register?tab=partner` và `/doi-tac`. */
export async function submitPartnerApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData);
  const values = {
    kind: String(raw.kind ?? "store"),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
    phone: String(raw.phone ?? ""),
    address: String(raw.address ?? ""),
    note: String(raw.note ?? ""),
  };
  const parsed = partnerApplySchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };
  }
  const res = await persistPartnerApplication(parsed.data);
  if (!res.ok) return { status: "error", message: res.message, values };
  return { status: "success", message: res.message };
}

/** Legacy form action (giữ tương thích nếu có form submit thuần). */
export async function applyPartner(form: FormData) {
  const raw = Object.fromEntries(form);
  const parsed = partnerApplySchema.safeParse({
    ...raw,
    phone: typeof raw.phone === "string" && raw.phone.trim() ? raw.phone : "000000000",
    address: typeof raw.address === "string" && raw.address.trim() ? raw.address : "Chưa cung cấp",
  });
  if (!parsed.success) return back("Kiểm tra tên đơn vị, email, số điện thoại và địa chỉ.");
  const res = await persistPartnerApplication(parsed.data);
  return back(res.message);
}

export async function reviewPartner(form: FormData) {
  await requireAdmin();
  const returnTo = String(form.get("returnTo") || "/admin/reviews?view=partner_apps");
  const db = await createClient();
  const { error } = await db.rpc("meal_review_partner", {
    application: String(form.get("id")),
    decision: String(form.get("decision")),
    reason: String(form.get("reason") || ""),
  });
  return redirectWithMessage(
    returnTo,
    error ? "Kiểm tra quyết định, lý do (bắt buộc khi từ chối) và trạng thái hồ sơ." : "Đã lưu kết quả duyệt đối tác.",
  );
}

export async function invitePartner(form: FormData) {
  await requireAdmin();
  const returnTo = String(form.get("returnTo") || "/admin/reviews?view=partner_apps");
  const db = await createClient();
  const { data } = await db.rpc("meal_applications");
  const list = z.array(z.object({ id: z.string(), email: z.email(), status: z.string() })).parse(data);
  const row = list.find((r) => r.id === form.get("id") && r.status === "approved");
  if (!row) return redirectWithMessage(returnTo, "Chỉ cấp tài khoản cho hồ sơ đã duyệt.");
  const { data: link, error } = await createServiceClient().auth.admin.generateLink({
    type: "magiclink",
    email: row.email,
  });
  if (error) return redirectWithMessage(returnTo, "Không tạo được liên kết mời. Hãy thử lại.");
  const url = new URL("/auth/confirm", clientEnv.NEXT_PUBLIC_APP_URL);
  url.searchParams.set("token_hash", link.properties.hashed_token);
  url.searchParams.set("type", "magiclink");
  url.searchParams.set("next", "/doi-tac");
  const provider = getEmailProvider();
  if (provider.id === "fake") return redirectWithMessage(returnTo, "Cần cấu hình dịch vụ gửi email.");
  try {
    await provider.send({
      to: row.email,
      tag: "market.partner",
      subject: "Kích hoạt tài khoản đối tác FoodSave",
      html:
        '<p>Hồ sơ đối tác FoodSave của bạn đã được duyệt.</p><p><a href="' +
        url.href.replaceAll("&", "&amp;") +
        '">Bấm vào đây để kích hoạt quyền đối tác</a></p><p>Sau khi đăng nhập, bạn có thể đặt mật khẩu riêng qua mục Quên mật khẩu để đăng nhập nhanh cho các lần sau.</p>',
      text: "Hồ sơ đối tác FoodSave đã được duyệt. Mở liên kết để nhận quyền đối tác: " + url.href,
    });
  } catch {
    return redirectWithMessage(returnTo, "Chưa gửi được email. Có thể bấm gửi lại.");
  }
  return redirectWithMessage(returnTo, "Đã gửi liên kết kích hoạt đến email đối tác.");
}

export async function claimPartner(form: FormData) {
  const db = await createClient();
  const id = String(form.get("id"));
  const kind = String(form.get("kind") || "");
  const { error } = await db.rpc("meal_claim_partner", { application: id });
  if (error) return back("Đăng nhập bằng đúng email đã được duyệt để kích hoạt quyền đối tác.");
  if (kind === "charity") redirect("/charity/beneficiaries");
  if (kind === "store") redirect("/store/meals");
  redirect("/store/meals");
}
