"use server";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { MARKET_PATH } from "@/features/market/links";
import { createClient, createServiceClient } from "@/server/db/supabase";
import { serverEnv } from "@/server/env";
import { requireAdmin } from "@/server/auth/guards";
import { clientEnv } from "@/lib/env.client";
import { getEmailProvider } from "@/server/providers/notify";
const back = (message: string): never => redirect("/doi-tac?message=" + encodeURIComponent(message));
export async function applyPartner(form: FormData) {
  const parsed = z
    .object({
      kind: z.enum(["store", "charity"]),
      name: z.string().trim().min(2).max(160),
      email: z.email().max(254),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return back("Kiểm tra tên và email liên hệ.");
  const db = createServiceClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] || "local";
  const hash = createHmac("sha256", serverEnv.IP_HASH_SECRET || serverEnv.SUPABASE_SERVICE_ROLE_KEY)
    .update(ip)
    .digest("hex");
  const limit = await db.rpc("consume_rate_limit", {
    p_key: "partner:" + hash,
    p_limit: 8,
    p_window: "1 hour",
  });
  if (!limit.data) return back("Vui lòng thử lại sau.");
  const { error } = await db.rpc("meal_apply", parsed.data);
  return back(error ? "Chưa gửi được hồ sơ." : "Đã tiếp nhận thông tin đăng ký đối tác.");
}
export async function reviewPartner(form: FormData) {
  await requireAdmin();
  const db = await createClient();
  const { error } = await db.rpc("meal_review_partner", {
    application: String(form.get("id")),
    decision: String(form.get("decision")),
    reason: String(form.get("reason") || ""),
  });
  return back(error ? "Kiểm tra quyết định, lý do và trạng thái hồ sơ." : "Đã lưu kết quả duyệt.");
}
export async function invitePartner(form: FormData) {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.rpc("meal_applications");
  const list = z.array(z.object({ id: z.string(), email: z.email(), status: z.string() })).parse(data);
  const row = list.find((r) => r.id === form.get("id") && r.status === "approved");
  if (!row) return back("Chỉ cấp tài khoản cho hồ sơ đã duyệt.");
  const { data: link, error } = await createServiceClient().auth.admin.generateLink({
    type: "magiclink",
    email: row.email,
  });
  if (error) return back("Không tạo được lời mời. Hãy thử lại.");
  const url = new URL("/auth/confirm", clientEnv.NEXT_PUBLIC_APP_URL);
  url.searchParams.set("token_hash", link.properties.hashed_token);
  url.searchParams.set("type", "magiclink");
  url.searchParams.set("next", "/doi-tac");
  const provider = getEmailProvider();
  if (provider.id === "fake") return back("Cần cấu hình dịch vụ gửi email.");
  try {
    await provider.send({
      to: row.email,
      tag: "market.partner",
      subject: "Kích hoạt tài khoản đối tác FoodSave",
      html:
        '<p>Hồ sơ của bạn đã được duyệt.</p><a href="' +
        url.href.replaceAll("&", "&amp;") +
        '">Kích hoạt tài khoản đối tác</a>',
      text: "Hồ sơ đã được duyệt. Mở liên kết để nhận quyền đối tác: " + url.href,
    });
  } catch {
    return back("Chưa gửi được email. Có thể gửi lại lời mời.");
  }
  return back("Đã gửi liên kết kích hoạt đến email đối tác.");
}
export async function claimPartner(form: FormData) {
  const db = await createClient();
  const { error } = await db.rpc("meal_claim_partner", { application: String(form.get("id")) });
  if (error) return back("Đăng nhập bằng email đã được duyệt để nhận quyền.");
  redirect(MARKET_PATH);
}
