import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { ROOT_DIR, VIDEO_DIR, loadVideoEnv } from "./env.mjs";

const requireFromRoot = createRequire(path.join(ROOT_DIR, "package.json"));
const { chromium } = requireFromRoot("@playwright/test");
const OTPAuth = requireFromRoot("otpauth");

const cfg = loadVideoEnv();
const fps = cfg.fps || 30;
const width = cfg.width || 1920;
const uiHeight = 968;

const timelinePath = path.join(VIDEO_DIR, "src", "generated", "timeline.json");
const scriptPath = path.join(VIDEO_DIR, "script.json");
const timeline = fs.existsSync(timelinePath)
  ? JSON.parse(fs.readFileSync(timelinePath, "utf8"))
  : JSON.parse(fs.readFileSync(scriptPath, "utf8"));

const rawDir = path.join(VIDEO_DIR, "raw");
const clipsDir = path.join(VIDEO_DIR, "public", "clips");
fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(clipsDir, { recursive: true });

/** Con trỏ chuột SVG đơn giản + hiệu ứng vòng tròn vàng gợn sóng khi bấm + ẩn icon dev & ribbon seed demo. */
const CURSOR_INIT_SCRIPT = () => {
  const init = () => {
    if (document.getElementById("__fs_cursor_root")) return;
    const style = document.createElement("style");
    style.id = "__fs_cursor_style";
    style.textContent = `
      html, body, * { cursor: none !important; }
      nextjs-portal { display: none !important; }
      p[role="note"].bg-brand-yellow-soft { display: none !important; }
      #__fs_cursor_root { position: fixed; inset: 0; pointer-events: none; z-index: 2147483647; overflow: hidden; }
      #__fs_pointer {
        position: fixed; top: 0; left: 0; width: 28px; height: 28px;
        transform: translate3d(-100px, -100px, 0);
        transition: transform 0.04s linear;
        filter: drop-shadow(0 3px 6px rgba(5, 36, 39, 0.35));
      }
      #__fs_pointer.pressed svg { transform: scale(0.86); }
      #__fs_pointer svg { transition: transform 90ms ease-out; transform-origin: 3px 3px; }
      .__fs_ripple {
        position: fixed; width: 14px; height: 14px; margin-left: -7px; margin-top: -7px;
        border-radius: 9999px; border: 3px solid #FFBC38; background: rgba(255, 188, 56, 0.25);
        box-shadow: 0 0 0 2px rgba(5, 68, 71, 0.35); pointer-events: none;
        animation: __fs_ripple_anim 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes __fs_ripple_anim {
        0% { transform: scale(0.6); opacity: 0.95; }
        100% { transform: scale(3.4); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    const root = document.createElement("div");
    root.id = "__fs_cursor_root";
    const ptr = document.createElement("div");
    ptr.id = "__fs_pointer";
    ptr.innerHTML = `<svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 3L21 12.2L13.4 14.3L10.3 22L4 3Z" fill="#13261E" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
    </svg>`;
    root.appendChild(ptr);
    document.documentElement.appendChild(root);

    window.__fsSetCursor = (x, y) => {
      ptr.style.transform = `translate3d(${x - 3}px, ${y - 3}px, 0)`;
    };
    window.__fsPulseClick = (x, y) => {
      ptr.classList.add("pressed");
      setTimeout(() => ptr.classList.remove("pressed"), 140);
      const r = document.createElement("div");
      r.className = "__fs_ripple";
      r.style.left = `${x}px`;
      r.style.top = `${y}px`;
      root.appendChild(r);
      setTimeout(() => r.remove(), 560);
    };
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeCursorController(page) {
  let cx = Math.round(width * 0.5);
  let cy = Math.round(uiHeight * 0.45);

  const sync = async (x, y) => {
    cx = x;
    cy = y;
    await page.mouse.move(x, y);
    await page.evaluate(([px, py]) => window.__fsSetCursor?.(px, py), [x, y]).catch(() => {});
  };

  const glideTo = async (tx, ty, durationMs = 420) => {
    const steps = Math.max(12, Math.round((durationMs / 1000) * 30));
    const sx = cx;
    const sy = cy;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      await sync(sx + (tx - sx) * e, sy + (ty - sy) * e);
      await sleep(durationMs / steps);
    }
  };

  const hoverLocator = async (locator, durationMs = 420) => {
    if (!(await locator.isVisible().catch(() => false))) return false;
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    const box = await locator.boundingBox();
    if (!box) return false;
    await glideTo(box.x + box.width / 2, box.y + box.height / 2, durationMs);
    return true;
  };

  const clickLocator = async (locator, durationMs = 420) => {
    await locator.waitFor({ state: "visible", timeout: 8000 });
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    const box = await locator.boundingBox();
    if (!box) return false;
    const tx = box.x + box.width / 2;
    const ty = box.y + box.height / 2;
    await glideTo(tx, ty, durationMs);
    await page.evaluate(([px, py]) => window.__fsPulseClick?.(px, py), [tx, ty]).catch(() => {});
    await page.mouse.click(tx, ty);
    return true;
  };

  const smoothScroll = async (deltaY, durationMs = 900) => {
    const steps = Math.max(15, Math.round((durationMs / 1000) * 30));
    const stepY = deltaY / steps;
    for (let i = 0; i < steps; i++) {
      await page.mouse.wheel(0, stepY);
      await sleep(durationMs / steps);
    }
  };

  return { sync, glideTo, hoverLocator, clickLocator, smoothScroll };
}

async function preSignIn(context, acct) {
  if (!acct?.email || !acct?.password) return false;
  const authPage = await context.newPage();
  try {
    await authPage.goto(`${cfg.baseUrl}/login`, { waitUntil: "networkidle" });
    await authPage.locator('input[name="email"]').fill(acct.email);
    await authPage.locator('input[name="password"]').fill(acct.password);
    await authPage.getByRole("button", { name: /^Đăng nhập$/i }).click();
    await authPage.waitForLoadState("networkidle");
    await sleep(600);
    if (acct.totpSecret) {
      await authPage.goto(
        `${cfg.baseUrl}/admin/mfa?next=${encodeURIComponent("/admin/reviews?view=partner_apps")}`,
        {
          waitUntil: "networkidle",
        },
      );
      const codeInput = authPage.locator('input#mfa-code, input[name="code"]').first();
      if (await codeInput.isVisible().catch(() => false)) {
        const totp = new OTPAuth.TOTP({
          algorithm: "SHA1",
          digits: 6,
          period: 30,
          secret: OTPAuth.Secret.fromBase32(acct.totpSecret),
        });
        await codeInput.click();
        await authPage.keyboard.type(totp.generate(), { delay: 25 });
        await authPage.getByRole("button", { name: /^Xác thực$/i }).click();
        await authPage.waitForLoadState("networkidle");
        await sleep(700);
      }
    }
    return true;
  } finally {
    await authPage.close();
  }
}

const JUDGE_PW = "FoodSaveJudge2026!";

async function recordScene(browser, scene) {
  const targetSec = scene.durationSec || scene.targetSeconds || 20;
  console.log(
    `[REC] Quay cảnh ${scene.id} (${scene.role}) — ${targetSec}s @ ${fps}fps (khớp mốc lời thoại)...`,
  );

  let storageState;
  const roleAcct =
    scene.id === "03-buyer"
      ? cfg.accounts.buyer
      : scene.id === "04-support"
        ? cfg.accounts.support
        : scene.id === "05-store-meals"
          ? cfg.accounts.store
          : scene.id === "06-store-b2b"
            ? { email: "giamkhao.cuahang@foodsave.test", password: JUDGE_PW }
            : scene.id === "07-charity"
              ? cfg.accounts.charity
              : scene.id === "08-volunteer"
                ? { email: "giamkhao.tnv@foodsave.test", password: JUDGE_PW }
                : scene.id === "09-admin"
                  ? cfg.accounts.admin
                  : null;

  if (roleAcct?.email && roleAcct?.password) {
    const setupCtx = await browser.newContext({ viewport: { width, height: uiHeight } });
    await preSignIn(setupCtx, roleAcct);
    storageState = await setupCtx.storageState();
    await setupCtx.close();
  }

  const context = await browser.newContext({
    viewport: { width, height: uiHeight },
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
    storageState,
    recordVideo: { dir: rawDir, size: { width, height: uiHeight } },
  });
  await context.addInitScript(CURSOR_INIT_SCRIPT);
  const page = await context.newPage();
  const startedAt = Date.now(); // Khóa mốc t=0.00s trùng khớp tuyệt đối với frame 0 của video!
  page.on("dialog", (d) => d.accept().catch(() => {}));
  const cursor = makeCursorController(page);

  /** Đợi tới đúng mốc giây `sec` kể từ đầu cảnh để hình khớp chính xác với lời đọc. */
  const at = async (sec) => {
    const remain = sec - (Date.now() - startedAt) / 1000;
    if (remain > 0.03) await sleep(remain * 1000);
  };

  if (scene.id === "01-landing") {
    // 0.0–7.5s: Hero giới thiệu FoodSave & Quỹ Suất treo
    await page.goto(`${cfg.baseUrl}/`, { waitUntil: "networkidle" });
    await cursor.sync(960, 420);
    await at(4.5);
    await cursor.glideTo(960, 560, 600);

    // 8.2s: "Ngay tại trang chủ, ai cũng có thể xem danh sách suất ăn đang mở mà chưa cần đăng nhập"
    await at(8.2);
    await cursor.smoothScroll(2150, 1400);

    // 12.6s: "theo dõi số liệu tác động thực tế"
    await at(12.6);
    await cursor.smoothScroll(-950, 950);

    // 15.0s: "chuyển nhanh song ngữ Việt Anh"
    await at(15.0);
    const enBtn = page.getByRole("button", { name: /^EN$/i }).first();
    if (await enBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(enBtn, 360);
    }
    await at(16.6);
    const viBtn = page.getByRole("button", { name: /^VI$/i }).first();
    if (await viBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(viBtn, 340);
    }

    // 17.6s: "và đóng góp trực tiếp vào Quỹ Suất treo qua mã VietQR ghi nhận tức thì"
    await at(17.6);
    const donateBtn = page.getByRole("button", { name: /Góp quỹ/i }).first();
    if (await donateBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(donateBtn, 380);
    }
    await at(19.1);
    const dlg = page.getByRole("dialog");
    const preset100 = dlg.getByRole("button", { name: "100K đ" });
    if (await preset100.isVisible().catch(() => false)) {
      await cursor.clickLocator(preset100, 320);
    }
    await at(20.0);
    const vietqrBtn = dlg.getByRole("button", { name: /CHUYỂN KHOẢN NHANH VIETQR/i });
    if (await vietqrBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(vietqrBtn, 340);
    }
  } else if (scene.id === "02-auth") {
    // 0.0–7.8s: /register tab Cá nhân ("gộp toàn bộ luồng đăng ký vào một màn hình duy nhất...")
    await page.goto(`${cfg.baseUrl}/register`, { waitUntil: "networkidle" });
    await cursor.sync(1330, 310);
    await at(4.2);
    await cursor.hoverLocator(page.getByRole("tab", { name: /Cá nhân/i }), 500);

    // 8.0s: "còn quán ăn và tổ chức từ thiện gửi hồ sơ kèm số điện thoại và địa chỉ ngay tại tab Đối tác..."
    await at(8.0);
    const partnerTab = page.getByRole("tab", { name: /Đối tác/i });
    if (await partnerTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(partnerTab, 400);
    }
    await at(10.2);
    const nameField = page.getByLabel("Tên quán hoặc tổ chức");
    if (await nameField.isVisible().catch(() => false)) {
      await cursor.clickLocator(nameField, 380);
      await page.keyboard.type("Tiệm Bánh An Nhiên", { delay: 38 });
    }
    await at(12.2);
    await cursor.hoverLocator(page.getByLabel("Số điện thoại liên hệ"), 420);
    await at(13.6);
    await cursor.hoverLocator(page.getByLabel("Địa chỉ / Khu vực hoạt động"), 420);

    // 16.4s: "Khi đăng nhập, hệ thống tự nhận diện vai trò và đưa thẳng vào đúng không gian làm việc."
    await at(16.4);
    const loginLink = page.getByRole("link", { name: /^Đăng nhập$/i }).first();
    if (await loginLink.isVisible().catch(() => false)) {
      await cursor.clickLocator(loginLink, 360);
      await page.waitForLoadState("networkidle");
      await page.locator('input[name="email"]').fill(cfg.accounts.buyer.email || "demo.buyer@foodsave.test");
      await page.locator('input[name="password"]').fill(cfg.accounts.buyer.password || "FoodSaveDemo2026!");
      await at(19.0);
      await cursor.clickLocator(page.getByRole("button", { name: /^Đăng nhập$/i }), 340);
      await page.waitForLoadState("networkidle");
    }
  } else if (scene.id === "03-buyer") {
    // 0.0–2.2s: Mở /suat-cuoi-ngay
    await page.goto(`${cfg.baseUrl}/suat-cuoi-ngay`, { waitUntil: "networkidle" });
    await cursor.sync(580, 360);

    // 2.2s: "tìm kiếm món ăn không cần gõ dấu"
    await at(2.2);
    const searchInput = page.getByPlaceholder("Tìm món hoặc quán");
    await cursor.clickLocator(searchInput, 360);
    await page.keyboard.type("banh mi", { delay: 50 });

    // 4.9s: "lọc theo loại món, giá thấp nhất hoặc quán gần vị trí của mình"
    await at(4.9);
    await searchInput.fill("");
    await at(5.8);
    const sortPrice = page.getByRole("button", { name: /Giá thấp nhất/i });
    if (await sortPrice.isVisible().catch(() => false)) {
      await cursor.clickLocator(sortPrice, 360);
    }
    await at(7.3);
    await cursor.hoverLocator(page.getByRole("button", { name: /Gần tôi/i }), 380);

    // 9.0s: "Mở chi tiết suất ăn sẽ thấy rõ giá giảm một nửa, khung giờ lấy, lưu ý dị ứng và nút chỉ đường"
    await at(9.0);
    await cursor.clickLocator(page.getByRole("button", { name: /Xem suất/i }).first(), 380);
    await at(11.4);
    await cursor.glideTo(760, 470, 500);
    await at(14.5);
    await cursor.hoverLocator(page.getByRole("link", { name: /Chỉ đường/i }).first(), 420);

    // 16.5s: "Ở bước đặt suất, bạn có thể chọn góp thêm một nghìn đồng cho Quỹ Suất treo"
    await at(16.5);
    const continueBtn = page.getByRole("button", { name: /Tiếp tục thanh toán/i });
    if (await continueBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(continueBtn, 360);
    }
    await at(18.7);
    const roundup = page.getByLabel(/1\.000/i);
    if (await roundup.isVisible().catch(() => false)) {
      await cursor.clickLocator(roundup, 340);
    }

    // 21.5s: "thanh toán qua QR SePay tự động xác nhận và nhận mã QR cỡ lớn để ghé quán lấy món"
    await at(21.5);
    const confirmBtn = page.getByRole("button", { name: /Xác nhận và mở QR/i });
    if (await confirmBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(confirmBtn, 360);
    }
    await at(23.8);
    const paidBtn = page.getByRole("button", { name: /Tôi đã chuyển khoản/i }).first();
    if (await paidBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(paidBtn, 360);
    }

    // 28.6s: "kèm hộp thư thông báo từng trạng thái đơn"
    await at(28.6);
    const noticeTab = page.getByRole("button", { name: /Thông báo/i }).first();
    if (await noticeTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(noticeTab, 360);
    }
  } else if (scene.id === "04-support") {
    // 0.0–5.0s: Banner Suất treo 0đ hôm nay
    await page.goto(`${cfg.baseUrl}/suat-cuoi-ngay?muc=suat-treo`, { waitUntil: "networkidle" });
    await cursor.sync(720, 340);

    // 5.0s: "hiển thị ngay các quán đang có suất miễn phí hôm nay"
    await at(5.0);
    await cursor.smoothScroll(380, 900);

    // 8.9s: "Chỉ cần nhập mã cá nhân có hiệu lực ba tháng, tối đa một suất mỗi ngày"
    await at(8.9);
    const profileTab = page.getByRole("button", { name: /^Hồ sơ$/i }).first();
    if (await profileTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(profileTab, 360);
    }

    // 13.4s: "bạn nhận ngay mã QR lấy suất không đồng thật kín đáo, không hiển thị tiền..."
    await at(13.4);
    const supportTab = page.getByRole("button", { name: /^Suất treo 0đ$/i }).first();
    if (await supportTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(supportTab, 340);
    }
    await at(14.6);
    const claimBtn = page.getByRole("button", { name: /Xem & nhận 0đ|Xem suất/i }).first();
    if (await claimBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(claimBtn, 380);
    }
  } else if (scene.id === "05-store-meals") {
    // 0.0–5.2s: Bảng điều khiển /store ("hiển thị ngay tổng quan hoạt động trong tháng")
    await page.goto(`${cfg.baseUrl}/store`, { waitUntil: "networkidle" });
    await cursor.sync(680, 340);
    await at(2.8);
    await cursor.glideTo(960, 360, 600);

    // 5.4s: "Vào mục Suất cuối ngày, bốn phân mục được sắp xếp gọn gàng:"
    await at(5.4);
    const mealsLink = page.getByRole("link", { name: /^Suất cuối ngày$/i }).first();
    if (await mealsLink.isVisible().catch(() => false)) {
      await cursor.clickLocator(mealsLink, 380);
      await page.waitForLoadState("networkidle");
    }

    // 9.5s: "đăng suất dư mới với giá giải cứu tự tính 50%... và ghim bản đồ địa điểm"
    await at(10.0);
    await cursor.smoothScroll(520, 1200);
    await at(15.2);
    await cursor.smoothScroll(320, 750);

    // 17.4s: "quản lý tăng giảm số lượng hoặc đóng sớm"
    await at(17.4);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    const manageTab = page.getByRole("tab", { name: /Quản lý suất/i });
    if (await manageTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(manageTab, 360);
    }

    // 20.9s: "quét mã QR giao suất và kiểm tra mã suất treo ẩn danh"
    await at(20.9);
    const deliverTab = page.getByRole("tab", { name: /Giao suất & QR/i });
    if (await deliverTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(deliverTab, 360);
    }

    // 25.4s: "cùng ví quán minh bạch phí mười phần trăm và gửi yêu cầu rút tiền"
    await at(25.4);
    const walletTab = page.getByRole("tab", { name: /Ví & Rút tiền/i });
    if (await walletTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(walletTab, 360);
    }
    await at(28.4);
    await cursor.smoothScroll(340, 800);
  } else if (scene.id === "06-store-b2b") {
    // 0.0–7.0s: /store/inventory ("phân hệ Lô tặng kết nối trực tiếp tới các tổ chức từ thiện")
    await page.goto(`${cfg.baseUrl}/store/inventory`, { waitUntil: "networkidle" });
    await cursor.sync(740, 340);

    // 7.2s: "Hệ thống tự phân loại độ tươi theo nhãn Xanh, Vàng, Đỏ kèm đồng hồ đếm ngược..."
    await at(7.2);
    await cursor.smoothScroll(480, 1400);
    await at(12.2);
    await cursor.smoothScroll(320, 1000);

    // 16.5s: "và xem bản đồ nhu cầu từ các mái ấm gần nhất"
    await at(16.5);
    const connectLink = page.getByRole("link", { name: /Nhu cầu gần bạn/i }).first();
    if (await connectLink.isVisible().catch(() => false)) {
      await cursor.clickLocator(connectLink, 380);
      await page.waitForLoadState("networkidle");
    }
  } else if (scene.id === "07-charity") {
    // 0.0–12.5s: /charity/donations (Bản đồ tương tác + lô Nhãn Đỏ + bán kính)
    await page.goto(`${cfg.baseUrl}/charity/donations`, { waitUntil: "networkidle" });
    await cursor.sync(1280, 560);

    // 4.5s: "từng cửa hàng trong bán kính mười cây số quanh điểm nhận"
    await at(4.5);
    await cursor.glideTo(1320, 620, 700);

    // 7.4s: "đánh dấu rõ lô nhãn Đỏ cần ưu tiên và tính sẵn lộ trình chuyến lấy hàng"
    await at(7.4);
    const seeMapBtn = page.getByRole("button", { name: /Xem trên bản đồ/i }).first();
    if (await seeMapBtn.isVisible().catch(() => false)) {
      await cursor.clickLocator(seeMapBtn, 420);
    }
    await at(10.0);
    const zoomIn = page.getByRole("button", { name: /Zoom in|Phóng to/i }).first();
    if (await zoomIn.isVisible().catch(() => false)) {
      await cursor.clickLocator(zoomIn, 340);
    }

    // 13.0s: "Đồng thời, trong mục Suất treo không đồng..."
    await at(13.0);
    const benLink = page.getByRole("link", { name: /^Suất treo 0đ$/i }).first();
    if (await benLink.isVisible().catch(() => false)) {
      await cursor.clickLocator(benLink, 380);
      await page.waitForLoadState("networkidle");
    }

    // 16.0s: "dễ dàng thêm người được giới thiệu bằng thông tin tối thiểu không thu giấy tờ tùy thân"
    await at(16.0);
    const addTab = page.getByRole("tab", { name: /Thêm người được giới thiệu/i });
    if (await addTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(addTab, 380);
    }

    // 20.8s: "sao chép hoặc in thẻ mã cá nhân, theo dõi số suất đã nhận, gia hạn hoặc thu hồi mã khi cần"
    await at(20.8);
    const listTab = page.getByRole("tab", { name: /Danh sách & Mã suất treo/i });
    if (await listTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(listTab, 380);
    }
    await at(24.2);
    await cursor.smoothScroll(280, 900);
  } else if (scene.id === "08-volunteer") {
    // 0.0–4.8s: /volunteer ("mở ứng dụng trên điện thoại để nhận chuyến")
    await page.goto(`${cfg.baseUrl}/volunteer`, { waitUntil: "networkidle" });
    await cursor.sync(960, 380);

    // 4.9s: "để nhận chuyến, xem ngay bản đồ lộ trình xe máy..."
    await at(4.9);
    const tripLink = page.locator('a[href^="/volunteer/trips/"]').first();
    if (await tripLink.isVisible().catch(() => false)) {
      await cursor.clickLocator(tripLink, 380);
      await page.waitForLoadState("networkidle");
    }

    // 6.6s: Cuộn thẳng vào bản đồ lộ trình xe máy
    await at(6.6);
    const mapEl = page.locator("canvas.maplibregl-canvas").first();
    if (await mapEl.count()) {
      await mapEl.scrollIntoViewIfNeeded();
      await at(8.6);
      const box = await mapEl.boundingBox();
      if (box) {
        await cursor.glideTo(box.x + box.width * 0.62, box.y + box.height * 0.42, 650);
        await at(10.0);
        await cursor.glideTo(box.x + box.width * 0.32, box.y + box.height * 0.56, 650);
      }
    }

    // 11.7s: "mở chỉ đường nhanh và xác nhận bàn giao gọn nhẹ tại từng điểm dừng"
    await at(11.7);
    await cursor.smoothScroll(-320, 750);
    await at(13.2);
    await cursor.hoverLocator(page.getByRole("link", { name: /Chỉ đường/i }).first(), 450);
  } else if (scene.id === "09-admin") {
    // 0.0–12.0s: /admin/reviews?view=partner_apps ("Tại Hàng đợi duyệt, quản trị viên rà soát trực tiếp hồ sơ đăng ký đối tác mới và gửi liên kết kích hoạt.")
    await page.goto(`${cfg.baseUrl}/admin/reviews?view=partner_apps`, { waitUntil: "networkidle" });
    await cursor.sync(760, 340);
    await at(6.4);
    await cursor.smoothScroll(220, 800);
    await at(9.5);
    await cursor.hoverLocator(page.getByRole("button", { name: /Duyệt đối tác/i }).first(), 480);

    // 12.1s: "Trong mục Quỹ và Suất ăn, toàn bộ năm nghiệp vụ được gom gọn: theo dõi Quỹ Suất treo tách bạch và xuất báo cáo CSV theo tháng"
    await at(12.1);
    const marketLink = page.getByRole("link", { name: /^Quỹ & Suất ăn$/i }).first();
    if (await marketLink.isVisible().catch(() => false)) {
      await cursor.clickLocator(marketLink, 380);
      await page.waitForLoadState("networkidle");
    }
    await at(18.6);
    await cursor.hoverLocator(page.getByRole("button", { name: /Tải báo cáo CSV/i }).first(), 480);

    // 21.8s: "duyệt cấp mã hỗ trợ ba tháng"
    await at(21.8);
    const refTab = page.getByRole("tab", { name: /Duyệt mã hỗ trợ/i }).first();
    if (await refTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(refTab, 340);
    }

    // 24.3s: "đối soát giao dịch SePay"
    await at(24.3);
    const ordTab = page.getByRole("tab", { name: /Đơn & SePay/i }).first();
    if (await ordTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(ordTab, 340);
    }

    // 26.5s: "duyệt rút tiền hai bước"
    await at(26.5);
    const payTab = page.getByRole("tab", { name: /Rút tiền quán/i }).first();
    if (await payTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(payTab, 340);
    }

    // 28.6s: "và cấu hình hệ thống"
    await at(28.6);
    const cfgTab = page.getByRole("tab", { name: /Cấu hình & Nhật ký/i }).first();
    if (await cfgTab.isVisible().catch(() => false)) {
      await cursor.clickLocator(cfgTab, 340);
    }

    // 30.5s: "Mọi thao tác đều lưu vết bất biến trong Nhật ký kiểm toán. FoodSave — cứu một bữa ăn, lan tỏa sẻ chia minh bạch."
    await at(30.5);
    const auditLink = page.getByRole("link", { name: /^Nhật ký$/i }).first();
    if (await auditLink.isVisible().catch(() => false)) {
      await cursor.clickLocator(auditLink, 380);
      await page.waitForLoadState("networkidle");
    }
    await at(34.5);
    await cursor.smoothScroll(360, 1400);
  }

  await at(targetSec);

  const video = page.video();
  await page.close();
  const rawPath = await video.path();
  await context.close();

  const outMp4 = path.join(clipsDir, `${scene.id}.mp4`);
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i",
      rawPath,
      "-t",
      String(targetSec),
      "-r",
      String(fps),
      "-vf",
      `scale=${width}:${uiHeight}:force_original_aspect_ratio=decrease,pad=${width}:${uiHeight}:(ow-iw)/2:(oh-ih)/2`,
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-crf",
      "16",
      "-preset",
      "fast",
      "-an",
      outMp4,
    ],
    { stdio: "ignore" },
  );
  console.log(`  ✓ Đã xuất clip 30fps đồng bộ (${width}x${uiHeight}): public/clips/${scene.id}.mp4`);
}

const onlyArg = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const targetScenes = onlyArg ? timeline.scenes.filter((s) => s.id === onlyArg) : timeline.scenes;

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await chromium.launch({
  headless: true,
  executablePath: fs.existsSync(chromePath) ? chromePath : undefined,
  args: [
    "--use-gl=angle",
    "--use-angle=metal",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  for (const scene of targetScenes) {
    await recordScene(browser, scene);
  }
} finally {
  await browser.close();
}

console.log("\nHoàn tất quay toàn bộ 9 cảnh đồng bộ từng mốc lời thoại!");
