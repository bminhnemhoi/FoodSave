export type Meal = {
  id: string;
  name: string;
  original: number;
  cost: number;
  stock: number;
  aid: number;
  time: string;
  allergy: string;
  photo: string;
};
export type Order = {
  code: string;
  meal: string;
  quantity: number;
  total: number;
  cost: number;
  gift: number;
  aid: boolean;
  person: string;
  day: string;
  expires: number;
  status: "pending" | "ready" | "done" | "expired" | "cancelled";
};
export type Person = {
  alias: string;
  area: string;
  code: string;
  status: "pending" | "active" | "revoked";
  until: number;
};
export type State = {
  withdrawals?: { id: string; amount: number; status: "pending" | "sent" | "rejected"; reference: string }[];
  meals: Meal[];
  orders: Order[];
  people: Person[];
  fund: number;
  wallet: number;
  events: string[];
  attempts: number;
  locked: number;
};
export const price = (m: Meal) => Math.max(Math.round(m.original / 2), m.cost);
export const day = (now: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(now);
export const money = (amount: number) => amount.toLocaleString("vi-VN") + " đ";
export function initial(): State {
  return {
    meals: ["Bánh mì đặc biệt", "Bánh ngọt cuối ngày", "Bánh mì que"].map((name, i) => ({
      id: String(i),
      name,
      original: [40000, 30000, 20000][i],
      cost: [16000, 12000, 8000][i],
      stock: 5,
      aid: 2,
      time: "17:00–20:00",
      allergy: "Có chứa lúa mì",
      photo: ["banh-mi.jpg", "banh-mi-ngot-tiem-banh.jpg", "banh-mi-que.jpg"][i],
    })),
    withdrawals: [],
    orders: [],
    people: [],
    fund: 200000,
    wallet: 0,
    events: ["Số dư quỹ mẫu ban đầu 200.000 đ"],
    attempts: 0,
    locked: 0,
  };
}
export function release(s: State, o: Order, status: "expired" | "cancelled") {
  if (o.status !== "pending") return;
  const m = s.meals.find((m) => m.id === o.meal)!;
  m.stock += o.quantity;
  o.status = status;
}
export function expire(s: State, now: number) {
  for (const o of s.orders) if (o.expires <= now && o.status === "pending") release(s, o, "expired");
}
export function order(s: State, id: string, qty: number, gift: boolean, person: string, now: number) {
  const m = s.meals.find((m) => m.id === id);
  if (!m || !Number.isSafeInteger(qty) || qty < 1) throw Error("Số lượng chưa hợp lệ.");
  const aid = Boolean(person);
  if (aid) {
    if (!s.people.some((p) => p.code === person && p.status === "active" && p.until > now))
      throw Error("Mã hỗ trợ không hợp lệ.");
    if (qty !== 1 || s.orders.some((o) => o.person === person && o.day === day(now)))
      throw Error("Hôm nay bạn đã nhận hoặc có mã nhận suất.");
    if (
      m.aid < 1 ||
      s.fund - s.orders.filter((o) => o.aid && o.status === "ready").reduce((v, o) => v + o.cost, 0) < m.cost
    )
      throw Error("Đã hết suất hỗ trợ hoặc ngân sách.");
    m.aid--;
  } else if (qty > m.stock - m.aid) throw Error("Số lượng vượt số suất đang bán.");
  m.stock -= qty;
  const code = crypto.randomUUID().toUpperCase();
  s.orders.unshift({
    code,
    meal: id,
    quantity: qty,
    total: aid ? 0 : price(m) * qty,
    cost: m.cost,
    gift: !aid && gift ? 1000 : 0,
    aid,
    person,
    day: day(now),
    expires: now + 600000,
    status: aid ? "ready" : "pending",
  });
  return code;
}
export function pay(s: State, code: string) {
  const o = s.orders.find((o) => o.code === code);
  if (o?.status !== "pending" || o.expires <= Date.now()) throw Error("Đơn không còn chờ thanh toán.");
  o.status = "ready";
  s.fund += o.gift;
  s.events.unshift("Thanh toán " + money(o.total) + " · góp quỹ " + money(o.gift));
}
export function deliver(s: State, code: string) {
  const o = s.orders.find((o) => o.code === code.trim().toUpperCase());
  if (o?.status !== "ready") throw Error("Mã không hợp lệ hoặc đơn đã giao.");
  if (o.aid) {
    s.fund -= o.cost;
    s.wallet += o.cost;
  } else {
    s.wallet += o.total - Math.round(o.total * 0.1);
  }
  o.status = "done";
  s.events.unshift(
    o.aid
      ? "Quỹ hoàn giá vốn " + money(o.cost)
      : "Giao đơn · quán nhận " + money(o.total - Math.round(o.total * 0.1)),
  );
}
