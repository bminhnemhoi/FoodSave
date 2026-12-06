import { expect, test } from "@playwright/test";

test("khách xem quỹ, tìm suất và mở hồ sơ đối tác", async ({ page }) => {
  await page.goto("/suat-cuoi-ngay");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Suất ngon cuối ngày");
  await expect(page.getByRole("heading", { name: "Quỹ Suất treo" })).toBeVisible();
  await page.getByRole("textbox", { name: "Tìm món hoặc quán" }).fill("ZZZZ no matching item");
  await expect(page.getByText("Chưa có suất phù hợp đang mở.")).toBeVisible();
  await page.getByRole("link", { name: "Đăng ký đối tác" }).click();
  await expect(page.getByLabel("Email nhận tài khoản")).toBeVisible();
});

test("chợ suất ăn mở quỹ và giữ điểm đến khi đăng nhập để nhận suất", async ({ page }) => {
  await page.goto("/suat-cuoi-ngay");
  await page
    .getByRole("navigation", { name: "Khám phá FoodSave" })
    .getByRole("link", { name: "Quỹ Suất treo" })
    .click();
  await expect(page).toHaveURL(/\/suat-cuoi-ngay\?muc=quy#quy-suat-treo$/);
  await expect(page.getByRole("link", { name: "Đăng nhập để góp quỹ" })).toHaveAttribute(
    "href",
    "/login?next=%2Fsuat-cuoi-ngay%3Fmuc%3Dquy%23quy-suat-treo",
  );

  await page
    .getByRole("navigation", { name: "Khám phá FoodSave" })
    .getByRole("link", { name: "Nhận suất treo" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hồ sơ của tôi");
  await page.getByRole("link", { name: "Đăng nhập bằng email" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fsuat-cuoi-ngay%3Fmuc%3Dho-so$/);
});
