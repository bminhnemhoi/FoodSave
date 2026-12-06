import { randomInt } from "node:crypto";
import { expect, test } from "@playwright/test";

import { createConfirmedUser, createOrgFor, loginAs, uniqueSuffix } from "../fixtures/users";

test("mua suất, tự xác nhận SePay, giao bằng mã và ghi vào ví", async ({ browser, page, request }) => {
  const webhookKey = process.env.E2E_MARKET_WEBHOOK_KEY;
  const bankAccount = process.env.E2E_MARKET_BANK_ACCOUNT;
  test.skip(!webhookKey || !bankAccount, "Cần máy chủ localhost có cấu hình SePay thử nghiệm.");
  test.setTimeout(150_000);

  const buyer = await createConfirmedUser({ prefix: "market-buyer" });
  const merchant = await createConfirmedUser({ prefix: "market-store" });
  const dish = `Bánh thử ${uniqueSuffix()}`;
  await createOrgFor(merchant, { kind: "store", status: "approved", name: `Quán ${dish}` });
  const storeContext = await browser.newContext();
  try {
    const store = await storeContext.newPage();
    await loginAs(store, merchant, "/suat-cuoi-ngay");
    await store.getByRole("button", { name: "Đối tác" }).click();
    const publish = store
      .locator("form")
      .filter({ has: store.getByRole("heading", { name: "Đăng suất dư" }) });
    await publish.getByLabel("Tên món").fill(dish);
    await publish.getByLabel("Loại món").fill("Bánh");
    await publish.getByLabel("Mô tả").fill("Món dùng để kiểm tra đơn thử nghiệm");
    await publish.getByLabel("Lưu ý dị ứng").fill("Lúa mì");
    await publish.getByLabel("Địa chỉ nhận").fill("Quận 3");
    await publish.getByLabel("Vĩ độ điểm nhận").fill("10.78");
    await publish.getByLabel("Kinh độ điểm nhận").fill("106.68");
    await publish.getByLabel("Giá gốc").fill("40000");
    await publish.getByLabel("Giá vốn").fill("16000");
    await publish.getByLabel("Tổng suất").fill("3");
    await publish.getByLabel("Dành cho suất treo").fill("1");
    await publish.getByRole("button", { name: "Đăng suất" }).click();
    await expect(store.getByText(dish, { exact: false }).filter({ hasText: "3 suất" })).toBeVisible();

    await loginAs(page, buyer, "/suat-cuoi-ngay");
    await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
    await expect(page.getByText("Đã ghi nhận.", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Khám phá" }).click();
    await page.getByRole("textbox", { name: "Tìm món hoặc quán" }).fill(dish);
    await page.getByRole("button", { name: "Xem suất" }).click();
    await page.getByRole("button", { name: "Tiếp tục thanh toán" }).click();
    await page.getByLabel("Góp 1.000 đ cho Quỹ Suất treo").check();
    await expect(page.getByText("21.000 đ", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Xác nhận và mở QR thanh toán" }).click();
    const order = page.locator("section").filter({ has: page.getByRole("heading", { name: dish }) });
    await expect(order.getByRole("img", { name: "QR chuyển khoản thanh toán" })).toBeVisible();
    const reference = await order.locator("code").innerText();
    const payment = await request.post("/api/market/sepay", {
      headers: { authorization: `Apikey ${webhookKey}` },
      data: {
        id: randomInt(10_000_000, 2_000_000_000),
        accountNumber: bankAccount,
        transferType: "in",
        transferAmount: 21_000,
        content: reference,
        referenceCode: uniqueSuffix(),
      },
    });
    expect(payment.status()).toBe(201);
    await expect(order.getByText("Đã thanh toán · Chờ nhận")).toBeVisible({ timeout: 15_000 });
    await order.getByRole("button", { name: "Mở mã lớn" }).click();
    const qr = page.getByRole("dialog", { name: "Mã nhận suất" });
    await expect(qr.getByRole("img", { name: "QR nhận món cỡ lớn" })).toBeVisible();
    const pickup = await qr.locator("code").innerText();

    await store.getByLabel("Mã nhận món").fill(pickup);
    await store.getByRole("button", { name: "Đối chiếu mã nhận món" }).click();
    await expect(store.getByRole("heading", { name: `1 × ${dish}` })).toBeVisible();
    store.once("dialog", (dialog) => dialog.accept());
    await store.getByRole("button", { name: "Giao suất", exact: true }).click();
    await expect(store.getByRole("heading", { name: "Ví quán · 18.000 đ" })).toBeVisible();
    await qr.getByRole("button", { name: "Đóng" }).click();
    await page.getByRole("button", { name: "Lịch sử", exact: true }).click();
    await expect(order.getByText("Đã nhận", { exact: true })).toBeVisible({ timeout: 15_000 });
  } finally {
    await storeContext.close();
  }
});
