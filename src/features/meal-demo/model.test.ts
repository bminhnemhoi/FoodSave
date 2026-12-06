import { describe, expect, it } from "vitest";
import { deliver, expire, initial, order, pay } from "./model";

describe("suất giải cứu và suất treo", () => {
  it("tách phần hỗ trợ và hoàn tồn đúng một lần", () => {
    const s = initial(),
      now = Date.now();
    order(s, "0", 3, false, "", now);
    expect(() => order(s, "0", 1, false, "", now)).toThrow();
    expire(s, now + 610000);
    expire(s, now + 620000);
    expect(s.meals[0].stock).toBe(5);
  });
  it("đối chiếu ví và quỹ sau hai loại đơn", () => {
    const s = initial(),
      now = Date.now();
    const sale = order(s, "0", 1, true, "", now);
    pay(s, sale);
    expect(() => pay(s, sale)).toThrow();
    deliver(s, sale);
    s.people.push({ alias: "A", area: "Q3", code: "TEST", status: "active", until: now + 100000 });
    const aid = order(s, "0", 1, false, "TEST", now);
    expect(() => order(s, "0", 1, false, "TEST", now)).toThrow();
    deliver(s, aid);
    expect(() => deliver(s, aid)).toThrow();
    expect(s.wallet).toBe(34000);
    expect(s.fund).toBe(185000);
  });
  it("không cấp suất vượt ngân sách", () => {
    const s = initial(),
      now = Date.now();
    s.fund = 15999;
    s.people.push({ alias: "A", area: "Q3", code: "TEST", status: "active", until: now + 100000 });
    expect(() => order(s, "0", 1, false, "TEST", now)).toThrow();
    expect(s.meals[0].stock).toBe(5);
  });
});
