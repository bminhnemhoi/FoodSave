import { z } from "zod";

import { createClient, createServiceClient } from "@/server/db/supabase";

const bodySchema = z.object({
  payref: z.string().regex(/^FS[A-F0-9]{32}$/),
  amount: z.number().int().positive().max(50_000_000),
});

/**
 * Xác nhận thanh toán mô phỏng (demo) — dùng đúng RPC `meal_payment` như webhook SePay thật
 * nhưng KHÔNG kết nối ngân hàng thật. Chỉ hoạt động khi `NEXT_PUBLIC_SEPAY_SIMULATE=true`.
 */
export async function POST(request: Request): Promise<Response> {
  if (process.env.NEXT_PUBLIC_SEPAY_SIMULATE !== "true") {
    return Response.json({ error: "Chế độ mô phỏng thanh toán đang tắt." }, { status: 403 });
  }

  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) {
    return Response.json({ error: "Bạn cần đăng nhập để xác nhận thanh toán." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Thông tin đơn thanh toán không hợp lệ." }, { status: 400 });
  }

  const { payref, amount } = parsed.data;
  const pid = Number(String(Date.now()).slice(-9)) * 100 + Math.floor(Math.random() * 90 + 10);
  const bankRef = `DEMO-${payref.slice(2, 10)}`;

  const { error } = await createServiceClient().rpc("meal_payment", {
    pid,
    amount,
    ref: payref,
    bank_ref: bankRef,
  });

  if (error) {
    return Response.json({ error: "Không thể xác nhận thanh toán mô phỏng." }, { status: 500 });
  }

  return Response.json({ success: true, bankRef }, { status: 201 });
}
