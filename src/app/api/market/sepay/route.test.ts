import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/server/db/supabase", () => ({ createServiceClient: () => ({ rpc }) }));
const transfer = {
  id: 1,
  accountNumber: "test-account",
  transferType: "in",
  transferAmount: 10000,
  content: "chuyen khoan FS" + "A".repeat(32),
  referenceCode: "TEST",
};
const request = (body: unknown, auth = "Apikey test-secret") =>
  new Request("http://localhost/api/market/sepay", {
    method: "POST",
    headers: { authorization: auth, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
describe("SePay webhook", () => {
  beforeEach(() => {
    vi.stubEnv("SEPAY_WEBHOOK_KEY", "test-secret");
    vi.stubEnv("NEXT_PUBLIC_SEPAY_ACCOUNT", "test-account");
    rpc.mockReset().mockResolvedValue({ error: null });
  });
  afterEach(() => vi.unstubAllEnvs());
  it("only accepts authenticated incoming transfers for the configured account", async () => {
    expect((await POST(request(transfer, ""))).status).toBe(401);
    expect((await POST(request({ ...transfer, accountNumber: "other" }))).status).toBe(400);
    expect((await POST(request({ ...transfer, transferType: "out" }))).status).toBe(201);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("uses the transaction ID for idempotency and normalizes the payment reference", async () => {
    expect((await POST(request({ ...transfer, code: "provider-prefix" }))).status).toBe(201);
    expect(rpc).toHaveBeenCalledWith("meal_payment", {
      pid: 1,
      amount: 10000,
      ref: "FS" + "A".repeat(32),
      bank_ref: "TEST",
    });
  });
  it("asks SePay to retry when the ledger cannot be updated", async () => {
    rpc.mockResolvedValue({ error: { code: "test" } });
    expect((await POST(request(transfer))).status).toBe(500);
  });
});
