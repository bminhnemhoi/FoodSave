"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import QRCode from "qrcode";
import { AlertTriangle, Clock, MapPin, Navigation, Search, X } from "lucide-react";
import type { ReactElement } from "react";
import { useWakeLock } from "@/components/qr/use-wake-lock";
import { createClient } from "@/lib/supabase/client";
import { useLanding } from "@/components/brand/landing/landing-context";
import { SavedMealFrame } from "@/components/brand/saved-meal-frame";
import styles from "@/components/brand/saved-meal-pages.module.css";
import { Admin } from "./admin";
import { Charity, Store } from "./partners";
import { Form, Field, values } from "./forms";
import {
  MARKET_ADMIN_PATH,
  MARKET_LOGIN,
  MARKET_PROFILE_LOGIN,
  MARKET_PROFILE_PATH,
  MARKET_SUPPORT_PATH,
} from "./links";
import type { HeaderViewer } from "@/core/access/resolve-home";
import {
  dashboard,
  inbox,
  type Notices,
  money,
  time,
  formatPickupWindow,
  formatCountdown,
  labels,
  vietnamDay,
  type Meal,
  type Market,
  type Command,
} from "./types";
const topics = {
  new: "Có suất mới",
  placed: "Đặt thành công",
  pickup: "Sắp hết giờ nhận",
  expired: "Đơn hết hạn",
};
const statusMessage = (msg: string) =>
  msg.includes("no rows") ? "Dữ liệu đã thay đổi hoặc mã không hợp lệ." : msg;

function FundDirectDonate(): ReactElement {
  const { openDonateModal } = useLanding();
  const presets = [50_000, 100_000, 200_000, 500_000, 1_000_000];
  return (
    <div>
      <p style={{ marginBlock: "10px 4px", fontWeight: 700, color: "#054447" }}>
        Góp quỹ trực tiếp qua VietQR / Thẻ / MoMo — không cần đăng nhập hay đăng ký:
      </p>
      <div className={styles.fundQuickGrid}>
        {presets.map((val) => (
          <button
            key={val}
            type="button"
            className={styles.fundPresetBtn}
            onClick={() => openDonateModal(val)}
          >
            {val >= 1_000_000 ? `${val / 1_000_000}Tr đ` : `${val / 1_000}K đ`}
          </button>
        ))}
      </div>
      <button type="button" className={styles.fundPrimaryBtn} onClick={() => openDonateModal(200_000)}>
        Góp Quỹ Suất treo ngay
      </button>
    </div>
  );
}
function QR({ code }: { code: string }): ReactElement {
  const [url, set] = useState("");
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const wakeLock = useWakeLock(open);
  useEffect(() => {
    let live = true;
    void QRCode.toDataURL(code, { width: 320 }).then((v) => {
      if (live) set(v);
    });
    return () => {
      live = false;
    };
  }, [code]);
  return (
    <>
      {url && <Image unoptimized width={320} height={320} src={url} alt="QR nhận suất" />}
      <code>{code}</code>
      <button
        onClick={() => {
          sheet.current?.showModal();
          setOpen(true);
        }}
      >
        Mở mã lớn
      </button>
      <dialog ref={sheet} className="pickup-screen" aria-label="Mã nhận suất" onClose={() => setOpen(false)}>
        <h2>Mã nhận suất</h2>
        {url && <Image unoptimized width={320} height={320} src={url} alt="QR nhận món cỡ lớn" />}
        <code>{code}</code>
        <p>{wakeLock === "on" ? "Màn hình được giữ bật." : "Nếu khó quét, hãy tăng độ sáng màn hình."}</p>
        <button onClick={() => sheet.current?.close()}>Đóng</button>
      </dialog>
    </>
  );
}
function distance(lat: number, lng: number, pos: number[]): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat - pos[0]) * rad) / 2) ** 2 +
    Math.cos(lat * rad) * Math.cos(pos[0] * rad) * Math.sin(((lng - pos[1]) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

function Checkout({
  meal,
  support,
  onOrder,
}: {
  meal: Meal;
  support: boolean;
  onOrder: (qty: number, gift: boolean) => Promise<void>;
}): ReactElement {
  const [qty, setQuantity] = useState(1);
  const [review, setReview] = useState(false);
  const [gift, setGift] = useState(false);
  const enoughStock = qty <= meal.stock - meal.aid;
  if (support) {
    return (
      <Form
        submit="Nhận suất 0 đ"
        confirm="Xác nhận nhận một suất tại quán này?"
        run={() => onOrder(1, false)}
      />
    );
  }
  return review ? (
    <Form submit="Xác nhận và mở QR thanh toán" disabled={!enoughStock} run={() => onOrder(qty, gift)}>
      <h3>Xác nhận thanh toán</h3>
      <p>
        {qty} × {meal.name} · {money(qty * meal.price)}
      </p>
      <label>
        <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} />
        Góp 1.000 đ cho Quỹ Suất treo
      </label>
      <p>
        Tổng chuyển khoản <strong>{money(qty * meal.price + (gift ? 1000 : 0))}</strong>
      </p>
      {!enoughStock && <p role="status">Số suất còn đã thay đổi. Vui lòng chọn lại số lượng.</p>}
      <button type="button" onClick={() => setReview(false)}>
        Đổi số lượng
      </button>
    </Form>
  ) : (
    <Form
      submit="Tiếp tục thanh toán"
      run={async (f) => {
        setQuantity(Number(f.get("qty")));
        setReview(true);
      }}
    >
      <Field
        name="qty"
        label="Số lượng"
        type="number"
        step={1}
        min={1}
        max={meal.stock - meal.aid}
        value={qty}
      />
    </Form>
  );
}
export function MarketApp({
  initial,
  serverNow,
  viewer,
  initialView,
  initialMealId,
  autoBuyerMode,
}: {
  initial: Market;
  serverNow: number;
  viewer?: HeaderViewer | null;
  initialView?: "Hồ sơ" | "Khám phá" | "Suất treo 0đ" | "Admin";
  initialMealId?: string;
  autoBuyerMode?: boolean;
}): ReactElement {
  const [s, set] = useState(initial),
    [notices, setNotices] = useState<Notices>([]),
    [view, go] = useState<string>(
      initialView ?? (initial.uid && !initial.profile?.mode && !autoBuyerMode ? "Hồ sơ" : "Khám phá"),
    ),
    [orgId, setOrg] = useState(""),
    [query, search] = useState(""),
    [cat, filter] = useState(""),
    [sort, orderBy] = useState(""),
    [pos, locate] = useState<number[]>(),
    [focus, select] = useState(initialMealId ?? ""),
    [msg, notify] = useState(""),
    [hist, setHist] = useState(false),
    [phone, setPhone] = useState(""),
    [now, tick] = useState(serverNow);
  const detailDialog = useRef<HTMLDialogElement>(null);
  const autoBuyerApplied = useRef(false);
  useEffect(() => {
    if (focus && !detailDialog.current?.open) detailDialog.current?.showModal();
  }, [focus]);
  const sequence = useRef(0),
    previous = useRef(initial),
    reminded = useRef(new Set<string>());
  const refresh = useCallback(async () => {
    const seq = ++sequence.current;
    const { data, error } = await createClient().rpc("meal_dashboard");
    if (error) throw Error(error.message);
    const next = dashboard.parse(data);
    if (seq !== sequence.current) return;
    const last = previous.current;
    previous.current = next;
    set(next);
    if (next.uid) {
      const result = await createClient().rpc("meal_notices");
      if (sequence.current !== seq) return;
      if (!result.error) setNotices(inbox.parse(result.data));
      const prefs = next.profile?.prefs || {};
      if (prefs.new !== false && next.meals.some((m) => !last.meals.some((x) => x.id === m.id)))
        notify("Có suất mới trong danh sách.");
      for (const o of next.orders.filter((o) => o.own)) {
        if (
          o.status === "expired" &&
          last.orders.some((x) => x.id === o.id && x.status === "pending") &&
          prefs.expired !== false
        )
          notify("Đơn " + o.name + " đã hết hạn.");
        if (
          o.status === "ready" &&
          last.orders.some((x) => x.id === o.id && x.status === "pending") &&
          prefs.placed !== false
        )
          notify("Đã xác nhận thanh toán.");
        if (
          o.ends &&
          o.status === "ready" &&
          Date.parse(o.ends) - Date.now() < 900000 &&
          prefs.pickup !== false &&
          !reminded.current.has(o.id)
        ) {
          reminded.current.add(o.id);
          notify("Sắp hết giờ nhận " + o.name);
        }
      }
    }
  }, []);
  useEffect(() => {
    if (s.uid) {
      void createClient()
        .rpc("meal_notices")
        .then((result) => {
          if (!result.error) setNotices(inbox.parse(result.data));
        });
    }
    const poll = setInterval(() => {
      if (!document.hidden) void refresh().catch(() => notify("Kết nối gián đoạn, đang thử lại."));
    }, 5000);
    const clock = setInterval(() => tick(Date.now()), 1000);
    const onFundUpdated = () => {
      void refresh().catch(() => {});
    };
    window.addEventListener("foodsave:fund-updated", onFundUpdated);
    return () => {
      window.removeEventListener("foodsave:fund-updated", onFundUpdated);
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [refresh, s.uid]);
  const pendingOps = useRef(new Map<string, string>());
  const run: Command = async (action, p) => {
    try {
      const key = JSON.stringify([s.uid, action, p]);
      const op = pendingOps.current.get(key) || crypto.randomUUID();
      pendingOps.current.set(key, op);
      const res = await createClient().rpc("meal_action", { action, p: { ...p, op } });
      if (res.error?.code) pendingOps.current.delete(key);
      if (res.error) throw Error(res.error.message);
      const data = res.data;
      if (data && typeof data === "object" && !Array.isArray(data) && data.error) {
        pendingOps.current.delete(key);
        throw Error(String(data.error));
      }
      await refresh();
      pendingOps.current.delete(key);
      notify(
        action === "check"
          ? data && typeof data === "object" && "valid" in data && data.valid
            ? "Mã hợp lệ"
            : "Mã không hợp lệ"
          : "Đã ghi nhận.",
      );
      return true;
    } catch (e) {
      notify(statusMessage(e instanceof Error ? e.message : "Không thể lưu."));
      return false;
    }
  };
  useEffect(() => {
    if (!autoBuyerMode || autoBuyerApplied.current || !s.uid || s.profile?.mode) return;
    autoBuyerApplied.current = true;
    void createClient()
      .rpc("meal_action", {
        action: "profile",
        p: {
          name: s.profile?.display_name ?? "",
          mode: "buyer",
          prefs: s.profile?.prefs ?? { new: true, placed: true, pickup: true, expired: true },
          op: crypto.randomUUID(),
        },
      })
      .then(() => refresh());
  }, [autoBuyerMode, refresh, s.profile, s.uid]);

  const unreadNotices = notices.filter((n) => !n.seen).length;
  const mealPhotoUrl = (photo: string) =>
    photo.startsWith("org/")
      ? createClient().storage.from("media").getPublicUrl(photo).data.publicUrl
      : photo;

  const support =
    s.profile?.mode === "support" &&
    s.support?.status === "active" &&
    Date.parse(s.support.until || "") > now;
  const today = vietnamDay(now);
  const org = s.orgs.find((o) => o.id === orgId) || s.orgs[0],
    meal = s.meals.find((m) => m.id === focus);
  const open = s.meals.filter(
    (m) =>
      !m.closed &&
      Date.parse(m.ends) > now &&
      (support ? m.aid > 0 && vietnamDay(m.starts) <= today : m.stock > m.aid),
  );
  const availableSupport = s.meals.reduce(
    (total, m) => total + (!m.closed && Date.parse(m.ends) > now ? m.aid : 0),
    0,
  );
  const dist = (m: Market["meals"][number]) =>
    pos && m.lat !== null && m.lng !== null ? distance(m.lat, m.lng, pos) : Infinity;
  const foldVi = (t: string) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase();
  const qFold = foldVi(query.trim());
  const list = open
    .filter((m) => (!qFold || foldVi(m.name + " " + m.shop).includes(qFold)) && (!cat || m.category === cat))
    .sort((a, b) => (sort === "price" ? a.price - b.price : sort === "near" ? dist(a) - dist(b) : 0));
  const own = s.orders.filter((o) => o.own);
  const visibleOrders = own.filter((o) => hist !== ["pending", "ready"].includes(o.status));
  const hasSupportToday = own.some((o) => o.support && o.day === today);
  const bank = process.env.NEXT_PUBLIC_SEPAY_BANK,
    account = process.env.NEXT_PUBLIC_SEPAY_ACCOUNT,
    simulatePay = process.env.NEXT_PUBLIC_SEPAY_SIMULATE === "true";
  function tab(v: string): void {
    go(v);
    select("");
    notify("");
  }
  const [prevInitialView, setPrevInitialView] = useState(initialView);
  if (initialView !== prevInitialView) {
    setPrevInitialView(initialView);
    if (initialView) go(initialView);
  }
  const supportMealsOpen = s.meals.filter(
    (m) => !m.closed && Date.parse(m.ends) > now && m.aid > 0 && vietnamDay(m.starts) <= today,
  );
  function handleHeaderSection(target: "market" | "support" | "fund"): void {
    if (target === "support") {
      tab("Suất treo 0đ");
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", MARKET_SUPPORT_PATH);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    tab("Khám phá");
    if (typeof window !== "undefined") {
      if (target === "fund") {
        window.history.replaceState(null, "", "/suat-cuoi-ngay?muc=quy#quy-suat-treo");
        window.requestAnimationFrame(() => {
          document.getElementById("quy-suat-treo")?.scrollIntoView({ behavior: "smooth" });
        });
      } else {
        window.history.replaceState(null, "", "/suat-cuoi-ngay");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }
  return (
    <SavedMealFrame
      section={view === "Suất treo 0đ" ? "support" : "market"}
      viewer={viewer}
      onSelectSection={handleHeaderSection}
      onSignOut={
        s.uid
          ? async () => {
              await createClient().auth.signOut();
              location.reload();
            }
          : undefined
      }
    >
      <main id="noi-dung" tabIndex={-1} className={`meal-demo ${styles.market} ${styles.container}`}>
        <nav className={styles.marketTabs} aria-label="Điều hướng chợ suất ăn">
          {["Khám phá", "Suất treo 0đ", "Đơn của tôi", "Hồ sơ", ...(s.uid ? ["Thông báo"] : [])].map((v) => (
            <button key={v} aria-current={view === v ? "page" : undefined} onClick={() => tab(v)}>
              {v}
              {v === "Thông báo" && unreadNotices > 0 && (
                <span className={styles.tabBadge} aria-label={`${unreadNotices} thông báo chưa đọc`}>
                  {unreadNotices > 99 ? "99+" : unreadNotices}
                </span>
              )}
            </button>
          ))}
          {viewer?.workspaceShortcut ? (
            <Link
              href={viewer.workspaceShortcut.href}
              style={{
                marginLeft: "auto",
                background: "#0E5B60",
                color: "#F9F6EC",
                borderColor: "#0E5B60",
                fontWeight: 700,
              }}
            >
              {viewer.workspaceShortcut.label} →
            </Link>
          ) : s.admin_mfa_required ? (
            <Link href={MARKET_ADMIN_PATH} style={{ marginLeft: "auto" }}>
              Xác thực để quản trị →
            </Link>
          ) : null}
        </nav>
        {msg && (
          <p role="status" className="feedback">
            {msg}
          </p>
        )}
        {view === "Khám phá" && (
          <>
            <div className={styles.marketIntro} data-support={Boolean(support)}>
              <div>
                <h1>{support ? "Suất treo hôm nay" : "Suất ngon cuối ngày"}</h1>
                <p>
                  {support
                    ? hasSupportToday
                      ? "Bạn đã có suất hôm nay."
                      : "Hôm nay bạn còn quyền nhận một suất."
                    : "Chọn món còn trong ngày với giá giảm và ghé quán lấy đúng giờ."}
                </p>
              </div>
              <div className={styles.marketPhoto}>
                <Image
                  src={support ? "/foodsave-mot-suat/nhan-suat.webp" : "/foodsave-mot-suat/dat-mon.webp"}
                  alt=""
                  fill
                  sizes="(max-width: 550px) 1px, 360px"
                />
              </div>
            </div>
            <div className="filters">
              <label className={styles.marketSearch}>
                <Search size={18} aria-hidden />
                <input
                  aria-label="Tìm món hoặc quán"
                  placeholder="Tìm món hoặc quán"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <select aria-label="Loại món" value={cat} onChange={(e) => filter(e.target.value)}>
                <option value="">Tất cả loại món</option>
                {Array.from(new Set(open.map((m) => m.category))).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <button
                aria-pressed={sort === "price"}
                onClick={() => orderBy(sort === "price" ? "" : "price")}
              >
                Giá thấp nhất
              </button>
              <button
                aria-pressed={sort === "near"}
                onClick={() => {
                  if (sort === "near") {
                    orderBy("");
                    return;
                  }
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                      (p) => {
                        locate([p.coords.latitude, p.coords.longitude]);
                        orderBy("near");
                      },
                      () => notify("Cần cho phép vị trí để xếp theo khoảng cách."),
                    );
                  } else {
                    notify("Trình duyệt chưa hỗ trợ vị trí. Bạn vẫn có thể tìm theo tên món hoặc quán.");
                  }
                }}
              >
                Gần tôi
              </button>
            </div>
            <div className="meal-grid">
              {list.map((m) => (
                <article key={m.id}>
                  <Image unoptimized src={mealPhotoUrl(m.photo)} alt={m.name} width={640} height={360} />
                  <div>
                    <small>
                      {m.shop}
                      {Number.isFinite(dist(m)) && " · " + dist(m).toFixed(1) + " km"}
                    </small>
                    <h2>{m.name}</h2>
                    <strong>{money(support ? 0 : m.price)}</strong>{" "}
                    {!support && <del>{money(m.original)}</del>}
                    <p>
                      Còn {support ? m.aid : m.stock - m.aid} suất ·{" "}
                      {formatPickupWindow(m.starts, m.ends, now)}
                    </p>
                    <button onClick={() => select(m.id)}>Xem suất</button>
                  </div>
                </article>
              ))}
            </div>
            {!list.length && <p className={styles.empty}>Chưa có suất phù hợp đang mở.</p>}
            <section id="quy-suat-treo" className={styles.marketFund}>
              <h2>Quỹ Suất treo 0đ</h2>
              <p>
                Mỗi khoản góp giúp quỹ trả đúng giá vốn cho quán khi người được giới thiệu đến nhận bữa ăn 0đ.
              </p>
              {(() => {
                const fundedCapacity = Math.floor(s.fund / 20_000);
                const progressMax = Math.max(20, s.served + availableSupport + fundedCapacity);
                const progressValue = s.served > 0 ? s.served : Math.min(progressMax, fundedCapacity);
                return (
                  <label>
                    {s.served > 0
                      ? `Suất treo đã phát: ${s.served} suất · ${availableSupport} suất đang mở tại quán`
                      : `Quỹ bảo trợ: ${fundedCapacity} suất · ${availableSupport} suất đang mở tại quán`}{" "}
                    <progress aria-label="Tiến độ Quỹ Suất treo" max={progressMax} value={progressValue} />
                  </label>
                );
              })()}
              <p style={{ fontSize: "1.25rem", fontWeight: 800, color: "#054447" }}>
                {money(s.fund)} trong quỹ · {s.served} suất đã phát
              </p>
              <FundDirectDonate />
            </section>
            <section aria-labelledby="market-faq-heading">
              <h2 id="market-faq-heading">Câu hỏi thường gặp</h2>
              <details>
                <summary>Nhận món tại quán như thế nào?</summary>Đưa QR hoặc mã nhận món trong Đơn của tôi cho
                nhân viên trong khung giờ hẹn.
              </details>
              <details>
                <summary>Thanh toán đơn suất cuối ngày ra sao?</summary>Bạn chuyển khoản theo mã QR kèm đúng
                mã đơn trong thời gian giữ đơn; hệ thống tự xác nhận qua SePay và mở mã QR nhận suất.
              </details>
              <details>
                <summary>Ai được nhận suất treo 0đ?</summary>Người được tổ chức từ thiện đối tác giới thiệu và
                Admin cấp mã cá nhân (hiệu lực 3 tháng, tối đa 1 suất mỗi ngày). Quán không thấy thông tin cá
                nhân người nhận.
              </details>
              <details>
                <summary>Quán hoặc tổ chức từ thiện đăng ký làm đối tác thế nào?</summary>Gửi hồ sơ tại mục{" "}
                <Link href="/register?tab=partner">Đăng ký đối tác</Link>. Admin sẽ xét duyệt và gửi liên kết
                cấp tài khoản qua email.
              </details>
            </section>
            <nav aria-label="Liên kết chợ suất ăn" className={styles.marketLinks}>
              <Link href="/register?tab=partner">Đăng ký đối tác</Link>
              <Link href="/terms">Điều khoản sử dụng</Link>
              <Link href="/privacy">Chính sách bảo mật</Link>
            </nav>
          </>
        )}
        {view === "Suất treo 0đ" && (
          <>
            <div className={styles.marketIntro} data-support="true">
              <div>
                <h1>Suất treo 0đ hôm nay</h1>
                <p>
                  {support
                    ? hasSupportToday
                      ? "Hôm nay bạn đã nhận 1 suất treo. Hẹn gặp bạn vào ngày mai."
                      : "Mã hỗ trợ của bạn đang hiệu lực — chọn quán bên dưới để nhận 1 suất 0đ hôm nay."
                    : "Người được tổ chức từ thiện giới thiệu và cấp mã cá nhân (hiệu lực 3 tháng, tối đa 1 suất/ngày) có thể nhận suất ăn 0đ ẩn danh tại quán."}
                </p>
              </div>
              <div className={styles.marketPhoto}>
                <Image
                  src="/foodsave-mot-suat/nhan-suat.webp"
                  alt=""
                  fill
                  sizes="(max-width: 550px) 1px, 360px"
                />
              </div>
            </div>

            {!support && (
              <section>
                <h2>Kích hoạt mã suất treo cá nhân</h2>
                {s.uid ? (
                  <Form
                    submit="Kích hoạt chế độ nhận suất 0đ"
                    run={async (f) => {
                      const ok = await run("activate", values(f));
                      if (ok) notify("Đã kích hoạt chế độ nhận suất treo 0đ!");
                      return ok;
                    }}
                  >
                    <Field name="code" label="Nhập mã do Tổ chức từ thiện cấp" />
                  </Form>
                ) : (
                  <p>
                    Bạn đã được tổ chức từ thiện cấp mã?{" "}
                    <Link href={MARKET_PROFILE_LOGIN} style={{ fontWeight: 700, color: "#0E5B60" }}>
                      Đăng nhập
                    </Link>{" "}
                    hoặc{" "}
                    <Link href="/register" style={{ fontWeight: 700, color: "#0E5B60" }}>
                      tạo tài khoản cá nhân
                    </Link>{" "}
                    để nhập mã và nhận suất 0đ.
                  </p>
                )}
              </section>
            )}

            <section>
              <h2>Quán đang có suất treo 0đ ({availableSupport} suất)</h2>
              <div className="meal-grid">
                {supportMealsOpen.map((m) => (
                  <article key={m.id}>
                    <Image unoptimized src={mealPhotoUrl(m.photo)} alt={m.name} width={640} height={360} />
                    <div>
                      <small>{m.shop}</small>
                      <h2>{m.name}</h2>
                      <strong>0 đ</strong>
                      <p>
                        Còn {m.aid} suất treo · {formatPickupWindow(m.starts, m.ends, now)}
                      </p>
                      {support ? (
                        <button onClick={() => select(m.id)}>Xem & nhận 0đ</button>
                      ) : (
                        <button type="button" onClick={() => tab("Hồ sơ")}>
                          Nhập mã để nhận
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              {supportMealsOpen.length === 0 && (
                <p className={styles.empty}>Hiện chưa có quán mở suất treo mới trong khung giờ này.</p>
              )}
            </section>
          </>
        )}
        {view === "Thông báo" && (
          <>
            <h1>Thông báo</h1>
            {!notices.length && <p>Bạn chưa có thông báo.</p>}
            {notices.some((n) => !n.seen) && (
              <button
                onClick={async () => {
                  const result = await createClient().rpc("meal_read_notices", {
                    through_id: notices[0].id,
                  });
                  if (result.error) notify("Chưa lưu được trạng thái đọc.");
                  else await refresh();
                }}
              >
                Đánh dấu đã đọc
              </button>
            )}
            {notices.map((n) => (
              <section key={n.id}>
                {!n.seen && <strong>Chưa đọc · </strong>}
                {n.message}
                <p>{time(n.created)}</p>
              </section>
            ))}
          </>
        )}
        {view === "Đơn của tôi" && (
          <>
            <h1>Đơn của tôi</h1>
            <button aria-pressed={!hist} onClick={() => setHist(false)}>
              Đang xử lý
            </button>
            <button aria-pressed={hist} onClick={() => setHist(true)}>
              Lịch sử
            </button>
            {visibleOrders.map((o) => (
              <section key={o.id}>
                <small>
                  {o.status === "ready" && !o.support ? "Đã thanh toán · Chờ nhận" : labels[o.status]}
                </small>
                <h2>{o.name || "Góp Quỹ Suất treo"}</h2>
                <p>
                  {o.delivered_at ? vietnamDay(o.delivered_at) : o.day}
                  {o.shop && " · " + o.shop + " · " + o.qty + " suất"}
                </p>
                {!o.support && <p>{money(o.total + o.gift)}</p>}
                {o.status === "pending" && (
                  <>
                    <p>
                      Thời gian giữ đơn còn{" "}
                      <strong>
                        {formatCountdown(Math.max(0, Math.ceil((Date.parse(o.expires) - now) / 1000)))}
                      </strong>
                    </p>
                    <code>{o.payref}</code>
                    {bank && account ? (
                      <>
                        <Image
                          unoptimized
                          src={
                            `https://img.vietqr.io/image/${encodeURIComponent(bank)}-${encodeURIComponent(account)}-compact2.png?` +
                            new URLSearchParams({
                              amount: String(o.total + o.gift),
                              addInfo: o.payref || "",
                            })
                          }
                          width={280}
                          height={320}
                          alt="QR chuyển khoản thanh toán"
                        />
                        {simulatePay && o.payref && (
                          <button
                            onClick={async () => {
                              const res = await fetch("/api/market/sepay/simulate", {
                                method: "POST",
                                headers: { "content-type": "application/json" },
                                body: JSON.stringify({
                                  payref: o.payref,
                                  amount: o.total + o.gift,
                                }),
                              });
                              if (!res.ok) {
                                notify("Chưa ghi nhận giao dịch. Vui lòng thử lại sau vài giây.");
                                return;
                              }
                              notify("Đã xác nhận thanh toán thành công.");
                              await refresh();
                            }}
                          >
                            Tôi đã chuyển khoản — Kiểm tra giao dịch
                          </button>
                        )}
                      </>
                    ) : (
                      <p>Chưa cấu hình tài khoản ngân hàng nhận chuyển khoản.</p>
                    )}
                    <button onClick={() => run("cancel", { id: o.id })}>Hủy đơn chưa thanh toán</button>
                  </>
                )}
                {o.status === "ready" && !o.support && (
                  <p role="status">Thanh toán thành công. Bạn có thể mở mã nhận suất.</p>
                )}
                {o.pickup && <QR code={o.pickup} />}
              </section>
            ))}
            {!visibleOrders.length && (
              <p>
                {!own.length ? (
                  <>Chưa có đơn. {!s.uid && <Link href={MARKET_LOGIN}>Đăng nhập</Link>}</>
                ) : hist ? (
                  "Chưa có đơn nào trong lịch sử."
                ) : (
                  "Hiện không có đơn đang xử lý."
                )}
              </p>
            )}
          </>
        )}
        {view === "Hồ sơ" && (
          <>
            <h1>Hồ sơ của tôi</h1>
            {s.uid && !s.profile?.mode && (
              <p>Chọn chế độ Người mua bên dưới, hoặc nhập mã giới thiệu để nhận suất treo.</p>
            )}
            {!s.uid ? (
              <>
                <Link href={MARKET_PROFILE_LOGIN}>Đăng nhập bằng email</Link> ·{" "}
                <Link href={`/register?next=${encodeURIComponent(MARKET_PROFILE_PATH)}`}>Đăng ký</Link>
                <Form
                  title="Đăng nhập bằng điện thoại"
                  submit="Gửi OTP"
                  run={async (f) => {
                    const number = String(f.get("phone"))
                      .trim()
                      .replace(/[ .()-]/g, "")
                      .replace(/^0/, "+84");
                    if (!/^\+[1-9]\d{7,14}$/.test(number)) {
                      throw Error("Nhập số điện thoại có mã quốc gia, ví dụ +84.");
                    }
                    const { error } = await createClient().auth.signInWithOtp({ phone: number });
                    if (error)
                      throw Error(
                        /provider|disabled|not enabled/i.test(error.message)
                          ? "Hệ thống gửi mã SMS đang tạm gián đoạn. Vui lòng đăng nhập bằng email để tiếp tục."
                          : error.message,
                      );
                    setPhone(number);
                  }}
                >
                  <Field name="phone" label="Số điện thoại (+84…)" type="tel" />
                </Form>
                {phone && (
                  <Form
                    submit="Xác thực OTP"
                    run={async (f) => {
                      const { error } = await createClient().auth.verifyOtp({
                        phone,
                        token: String(f.get("otp")).trim(),
                        type: "sms",
                      });
                      if (error) throw error;
                      await refresh();
                    }}
                  >
                    <label>
                      Mã OTP
                      <input name="otp" inputMode="numeric" autoComplete="one-time-code" required />
                    </label>
                  </Form>
                )}
              </>
            ) : (
              <>
                <Form
                  title="Mã giới thiệu cá nhân"
                  submit="Kích hoạt chế độ hỗ trợ"
                  run={(f) => run("activate", values(f))}
                >
                  <Field name="code" label="Nhập mã" />
                </Form>
                {s.support?.until && (
                  <p>
                    {s.support.status === "revoked"
                      ? "Mã giới thiệu đã bị thu hồi."
                      : Date.parse(s.support.until) <= now
                        ? `Mã giới thiệu đã hết hạn vào ${time(s.support.until)}.`
                        : `Hiệu lực đến ${time(s.support.until)}`}
                  </p>
                )}
                {s.profile?.locked_until && Date.parse(s.profile.locked_until) > now && (
                  <p>Nhập mã bị khóa tạm đến {time(s.profile.locked_until)}.</p>
                )}
                <Form
                  key={`profile-${s.profile?.mode ?? ""}-${s.support?.status ?? ""}-${s.support?.until ?? ""}`}
                  title="Chế độ và thông báo"
                  submit="Lưu hồ sơ"
                  run={(f) =>
                    run("profile", {
                      name: String(f.get("name")),
                      mode: String(f.get("mode")),
                      prefs: Object.fromEntries(Object.keys(topics).map((k) => [k, f.has(k)])),
                    })
                  }
                >
                  <Field
                    name="name"
                    label="Tên hiển thị"
                    required={false}
                    value={s.profile?.display_name || ""}
                  />
                  <select name="mode" aria-label="Chế độ" defaultValue={support ? "support" : "buyer"}>
                    <option value="buyer">Người mua</option>
                    {s.support?.status === "active" && Date.parse(s.support.until ?? "") > now && (
                      <option value="support">Được tổ chức giới thiệu</option>
                    )}
                  </select>
                  {Object.entries(topics).map(([k, label]) => (
                    <label key={k}>
                      <input type="checkbox" defaultChecked={s.profile?.prefs[k] !== false} name={k} />
                      {label}
                    </label>
                  ))}
                </Form>
              </>
            )}
          </>
        )}
        {view === "Đối tác" && org && (
          <>
            <select aria-label="Tổ chức đang quản lý" value={org.id} onChange={(e) => setOrg(e.target.value)}>
              {s.orgs.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            {org.kind === "store" ? (
              <Store now={now} key={org.id} s={s} org={org} run={run} />
            ) : (
              <Charity now={now} s={s} org={org.id} run={run} />
            )}
          </>
        )}
        {view === "Admin" && s.admin && <Admin s={s} run={run} now={now} />}
        {meal && (
          <dialog
            ref={detailDialog}
            className="sheet"
            aria-label="Chi tiết suất ăn"
            onClick={(e) => {
              if (e.target === detailDialog.current) select("");
            }}
            onClose={() => select("")}
          >
            <button
              type="button"
              className={styles.sheetCloseBtn}
              aria-label="Đóng chi tiết suất ăn"
              onClick={() => select("")}
            >
              <X size={20} aria-hidden />
            </button>

            <div className={styles.sheetScroll}>
              <div className={styles.sheetHero}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mealPhotoUrl(meal.photo)} alt={meal.name} />
                <span className={styles.sheetBadge}>
                  {support
                    ? "Suất treo 0đ"
                    : meal.original > 0
                      ? `-${Math.round((1 - meal.price / meal.original) * 100)}%`
                      : "Suất cuối ngày"}
                </span>
              </div>

              <div className={styles.sheetBody}>
                <div>
                  <p className={styles.sheetShop}>
                    {meal.shop}
                    {Number.isFinite(dist(meal)) && ` · ${dist(meal).toFixed(1)} km`}
                  </p>
                  <h2>{meal.name}</h2>
                </div>

                <div className={styles.sheetPriceRow}>
                  <span className={styles.sheetPrice}>{money(support ? 0 : meal.price)}</span>
                  {!support && <del className={styles.sheetOriginal}>{money(meal.original)}</del>}
                  <span className={styles.sheetStockPill}>
                    Còn {support ? meal.aid : meal.stock - meal.aid} suất
                  </span>
                </div>

                {meal.description && (
                  <p style={{ margin: 0, color: "#2D3A35", lineHeight: 1.6 }}>{meal.description}</p>
                )}

                <div className={styles.sheetMetaRow}>
                  <Clock size={17} aria-hidden />
                  <span>
                    <strong>Khung giờ nhận:</strong> {formatPickupWindow(meal.starts, meal.ends, now)}
                  </span>
                </div>

                <div className={styles.sheetMetaRow}>
                  <MapPin size={17} aria-hidden />
                  <span>
                    <strong>Địa chỉ quán:</strong> {meal.address}
                  </span>
                </div>

                {meal.allergy && (
                  <div className={styles.sheetAllergy}>
                    <AlertTriangle size={17} aria-hidden />
                    <span>
                      <strong>Lưu ý dị ứng:</strong> {meal.allergy}
                    </span>
                  </div>
                )}

                {s.uid &&
                  s.profile?.mode &&
                  !(s.profile.mode === "support" && !support) &&
                  !(support && hasSupportToday) &&
                  (!support && (!bank || !account) ? (
                    <p style={{ margin: 0, color: "#5A6A64", fontSize: "0.9rem" }}>
                      Thanh toán chuyển khoản tạm thời chưa khả dụng.
                    </p>
                  ) : (
                    <Checkout
                      key={meal.id}
                      meal={meal}
                      support={support}
                      onOrder={async (qty, gift) => {
                        if (
                          await run("order", {
                            id: meal.id,
                            qty,
                            gift,
                            price: meal.price,
                            support: Boolean(support),
                          })
                        ) {
                          tab("Đơn của tôi");
                          setHist(false);
                        }
                      }}
                    />
                  ))}

                {msg && (
                  <p role="status" className="feedback" style={{ margin: 0 }}>
                    {msg}
                  </p>
                )}
              </div>
            </div>

            <div className={styles.sheetActions}>
              <a
                className={styles.sheetSecondaryCta}
                href={
                  "https://www.google.com/maps/dir/?api=1&destination=" +
                  encodeURIComponent(
                    meal.lat !== null && meal.lng !== null ? meal.lat + "," + meal.lng : meal.address,
                  )
                }
                target="_blank"
                rel="noreferrer"
              >
                <Navigation size={15} aria-hidden />
                Chỉ đường
              </a>

              {!s.uid && (
                <Link
                  className={styles.sheetPrimaryCta}
                  href={`/login?next=${encodeURIComponent(`/suat-cuoi-ngay?mon=${meal.id}`)}`}
                >
                  Đăng nhập để đặt suất
                </Link>
              )}

              {s.uid && (!s.profile?.mode || (s.profile.mode === "support" && !support)) && (
                <button type="button" className={styles.sheetPrimaryCta} onClick={() => tab("Hồ sơ")}>
                  Chọn chế độ trong Hồ sơ
                </button>
              )}

              {s.uid && support && hasSupportToday && (
                <button
                  type="button"
                  className={styles.sheetPrimaryCta}
                  onClick={() => {
                    tab("Đơn của tôi");
                    setHist(false);
                  }}
                >
                  Xem suất treo của tôi
                </button>
              )}
            </div>
          </dialog>
        )}
      </main>
    </SavedMealFrame>
  );
}
