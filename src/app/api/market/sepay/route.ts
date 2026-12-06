import { timingSafeEqual, createHash } from "node:crypto";
import { z } from "zod";
import { createServiceClient } from "@/server/db/supabase";
const payload = z.object({
  id: z.number().int().positive(),
  transferType: z.enum(["in", "out"]),
  transferAmount: z.number().int().positive(),
  accountNumber: z.string(),
  code: z.string().nullish(),
  content: z.string(),
  referenceCode: z.string().nullish(),
});
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.SEPAY_WEBHOOK_KEY,
    account = process.env.NEXT_PUBLIC_SEPAY_ACCOUNT;
  if (!secret || !account) return Response.json({ success: false }, { status: 503 });
  const hash = (s: string) => createHash("sha256").update(s).digest();
  if (!timingSafeEqual(hash(request.headers.get("authorization") || ""), hash("Apikey " + secret)))
    return Response.json({ success: false }, { status: 401 });
  const parsed = payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.accountNumber !== account)
    return Response.json({ success: false }, { status: 400 });
  const t = parsed.data;
  if (t.transferType === "in") {
    const pattern = /FS[A-F0-9]{32}(?![A-Z0-9])/;
    const ref =
      t.code?.toUpperCase().match(pattern)?.[0] ??
      t.content.toUpperCase().match(pattern)?.[0] ??
      t.content.slice(0, 180);
    const { error } = await createServiceClient().rpc("meal_payment", {
      pid: t.id,
      amount: t.transferAmount,
      ref,
      bank_ref: t.referenceCode || "",
    });
    if (error) return Response.json({ success: false }, { status: 500 });
  }
  return Response.json({ success: true }, { status: 201 });
}
