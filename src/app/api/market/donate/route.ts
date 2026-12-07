import { createHash, createHmac } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";

import { getUser } from "@/server/auth/session";
import { createServiceClient } from "@/server/db/supabase";
import { serverEnv } from "@/server/env";

const bodySchema = z.object({
  amount: z.number().int().min(10_000).max(500_000_000),
  payref: z
    .string()
    .regex(/^FS[A-F0-9]{32}$/)
    .optional(),
  confirm: z.boolean().optional().default(false),
});

const createdOrderSchema = z.object({
  id: z.string(),
  payref: z.string().regex(/^FS[A-F0-9]{32}$/),
  amount: z.number().int().positive(),
  expires: z.string(),
});

/**
 * Tạo khoản góp Quỹ Suất treo trực tiếp (hỗ trợ cả khách chưa đăng nhập) với mã FS... khớp SePay.
 * Khi `confirm: true` và `NEXT_PUBLIC_SEPAY_SIMULATE === "true"`, ghi nhận trực tiếp qua RPC `meal_payment`
 * để số dư Quỹ Suất treo trong DB (`meal_ledger`) cập nhật theo thời gian thực.
 */
export async function POST(request: Request): Promise<Response> {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Số tiền góp quỹ phải từ 10.000 đ trở lên." }, { status: 400 });
  }

  const db = createServiceClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] || "local";
  const ipHash = createHmac("sha256", serverEnv.IP_HASH_SECRET || serverEnv.SUPABASE_SERVICE_ROLE_KEY)
    .update(ip)
    .digest("hex");
  const limit = await db.rpc("consume_rate_limit", {
    p_key: "donate:ip:" + ipHash,
    p_limit: 25,
    p_window: "1 hour",
  });
  if (!limit.data) {
    return Response.json({ error: "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút." }, { status: 429 });
  }

  const { amount, confirm } = parsed.data;
  let payref = parsed.data.payref;

  if (!payref) {
    const user = await getUser();
    const { data, error } = await db.rpc("meal_public_donate", {
      p_amount: amount,
      p_uid: user?.id ?? null,
    });
    const created = createdOrderSchema.safeParse(data);
    if (error || !created.success) {
      return Response.json({ error: "Chưa tạo được mã đóng góp quỹ. Vui lòng thử lại." }, { status: 500 });
    }
    payref = created.data.payref;
  }

  let confirmed = false;
  if (confirm && process.env.NEXT_PUBLIC_SEPAY_SIMULATE === "true") {
    const hashBytes = createHash("sha256").update(payref).digest();
    // Sinh pid dương ổn định từ payref để chống ghi trùng nếu bấm lại
    const pid = (hashBytes.readUInt32BE(0) % 2_000_000_000) + 10_000;
    const bankRef = `FUND-${payref.slice(2, 10)}`;
    const { error } = await db.rpc("meal_payment", {
      pid,
      amount,
      ref: payref,
      bank_ref: bankRef,
    });
    if (error) {
      return Response.json({ error: "Không thể ghi nhận khoản góp vào Quỹ." }, { status: 500 });
    }
    confirmed = true;
  }

  return Response.json({ ok: true, payref, amount, confirmed }, { status: 201 });
}
