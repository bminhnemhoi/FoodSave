import { z } from "zod";
const str = z.string(),
  num = z.number(),
  nullable = str.nullable();
const meal = z.object({
  id: str,
  org: str,
  shop: str,
  name: str,
  category: str,
  description: str,
  allergy: str,
  photo: str,
  address: str,
  lat: num.nullable(),
  lng: num.nullable(),
  original: num,
  cost: num.optional(),
  price: num,
  stock: num,
  aid: num,
  starts: str,
  ends: str,
  closed: z.boolean(),
  created: str,
});
const order = z.object({
  id: str,
  meal: nullable,
  own: z.boolean().nullable().transform(Boolean),
  name: nullable,
  shop: nullable,
  org: nullable,
  qty: num,
  total: num,
  gift: num,
  fee: num,
  support: z.boolean(),
  status: str,
  day: str,
  expires: str,
  starts: nullable,
  ends: nullable,
  delivered_at: nullable,
  payref: nullable,
  pickup: nullable,
});
const account = z.object({ bank: str, account: str, holder: str });
export const dashboard = z.object({
  uid: nullable,
  admin: z.boolean(),
  admin_mfa_required: z.boolean(),
  orgs: z.array(z.object({ id: str, name: str, kind: str, manager: z.boolean() })),
  profile: z
    .object({
      mode: nullable,
      display_name: nullable,
      prefs: z.record(str, z.boolean()),
      locked_until: nullable,
    })
    .nullable(),
  support: z.object({ until: nullable, status: str }).nullable(),
  config: z.object({ fee: num, ratio: num, minimum: num, hold: num, months: num }),
  meals: z.array(meal),
  orders: z.array(order),
  people: z.array(
    z.object({
      id: str,
      org: str,
      alias: str,
      area: str,
      status: str,
      code: nullable,
      until: nullable,
      reason: nullable,
      received: num,
    }),
  ),
  fund: num,
  served: num,
  ledger: z.array(z.object({ id: num, at: str, kind: str, amount: num, org: nullable, order_id: nullable })),
  payouts: z.array(
    z.object({
      id: str,
      org: str,
      amount: num,
      status: str,
      deadline: str,
      reference: nullable,
      approved_at: nullable,
      approved_by: nullable.optional(),
      resolved_at: nullable,
      destination: account,
    }),
  ),
  accounts: z.array(account.extend({ org: str })),
  payments: z.array(
    z.object({
      id: num,
      amount: num,
      ref: str,
      bank_ref: nullable,
      at: str,
      matched: nullable,
      refund_reference: nullable,
      resolution: z.enum([
        "matched",
        "refunded",
        "unknown_reference",
        "late",
        "already_paid",
        "wrong_amount",
        "unmatched",
      ]),
    }),
  ),
  audit: z.array(z.object({ id: num, actor: nullable, action: str, target: nullable, at: str })),
});
export type Market = z.infer<typeof dashboard>;
export type Meal = z.infer<typeof meal>;
export type Command = (
  name: string,
  params: Record<string, string | number | boolean | Record<string, boolean>>,
) => Promise<boolean>;
export const money = (v: number) => v.toLocaleString("vi-VN") + " đ";
export const vietnamDay = (value: number | string): string =>
  new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
export const vietnamDateTime = (value: number | string): string =>
  new Date(value).toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).slice(0, 16).replace(" ", "T");
export const vietnamTimestamp = (value: string): string => new Date(value + "+07:00").toISOString();
export const payoutStatus = (status: string): string =>
  status === "pending" ? "Chờ xử lý" : (labels[status] ?? status);
export const deliveryPreview = z.object({ id: str, name: str, qty: num, support: z.boolean() });
export const time = (v: string) =>
  new Date(v).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "short",
    timeStyle: "short",
  });

const hhmm = (v: string) =>
  new Date(v).toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

/** Hiển thị khung giờ nhận món gọn gàng, tự nhiên thay vì dải ngày dài. */
export function formatPickupWindow(starts: string, ends: string, now: number): string {
  const startMs = Date.parse(starts);
  const endMs = Date.parse(ends);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return `${time(starts)} – ${time(ends)}`;
  const startDay = vietnamDay(startMs);
  const endDay = vietnamDay(endMs);
  const today = vietnamDay(now);
  if (startDay === endDay) {
    return startDay === today
      ? `Hôm nay, ${hhmm(starts)} – ${hhmm(ends)}`
      : `${hhmm(starts)} – ${hhmm(ends)} (${startDay.split("-").reverse().slice(0, 2).join("/")})`;
  }
  const spanHours = (endMs - startMs) / 3_600_000;
  if (spanHours > 36) {
    return "Đang mở nhận cuối ngày hôm nay";
  }
  return `${time(starts)} – ${time(ends)}`;
}

/** Định dạng bộ đếm ngược dạng MM:SS rõ ràng. */
export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
export const labels: Record<string, string> = {
  ready: "Chờ nhận",
  pending: "Chờ thanh toán",
  done: "Đã nhận",
  cancelled: "Đã hủy",
  expired: "Hết hạn",
  overdue: "Quá giờ nhận",
  refunded: "Đã hoàn tiền",
  direct: "Góp trực tiếp",
  roundup: "Góp khi mua",
  support: "Chi suất treo",
  refund: "Hoàn tiền",
  delivery: "Giao suất",
  withdraw: "Rút tiền",
  release: "Hoàn số dư",
  sent: "Đã chuyển",
  rejected: "Bị từ chối",
};

export const inbox = z.array(z.object({ id: num, message: str, created: str, seen: z.boolean() }));
export type Notices = z.infer<typeof inbox>;
