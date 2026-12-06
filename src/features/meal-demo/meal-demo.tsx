"use client";
import Image from "next/image";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/contact";
import dynamic from "next/dynamic";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import { day, deliver, expire, initial, money, order, pay, price, release, type State } from "./model";
import "./meals.css";

const Scanner = dynamic(() => import("@/components/qr/qr-scanner"), { ssr: false });
const key = "foodsave.meals.demo.v1";
const views = ["Khám phá", "Đơn của tôi", "Hồ sơ", "Quán", "Tổ chức", "Admin"] as const;
type View = (typeof views)[number];
const statuses = {
  pending: "Chờ thanh toán",
  ready: "Chờ nhận",
  done: "Đã nhận",
  expired: "Hết hạn",
  cancelled: "Đã hủy",
};
function read(): State {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : initial();
}
function fields(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
}
function QR({ value }: { value: string }) {
  const [url, set] = useState("");
  useEffect(() => {
    let live = true;
    void QRCode.toDataURL(value, { width: 220 }).then((v) => {
      if (live) set(v);
    });
    return () => {
      live = false;
    };
  }, [value]);
  return url ? <Image unoptimized src={url} width={220} height={220} alt="Mã QR của đơn" /> : null;
}
export function MealDemo() {
  const [s, set] = useState(initial),
    [view, setView] = useState<View>("Khám phá"),
    [notice, setNotice] = useState(""),
    [q, setQuery] = useState(""),
    [sort, setSort] = useState(false),
    [detail, setDetail] = useState(""),
    [user, setUser] = useState(false),
    [person, setPerson] = useState(""),
    [clock, setClock] = useState(0),
    [scan, setScan] = useState(false),
    [handover, setHandover] = useState(""),
    [history, setHistory] = useState(false),
    [otp, setOtp] = useState(false),
    [estimate, setEstimate] = useState(20000),
    [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const sync = () => {
      const next = read();
      expire(next, Date.now());
      set(next);
      setClock(Date.now());
    };
    const initTimer = setTimeout(() => {
      sync();
      setUser(sessionStorage.getItem(key + ".login") === "1");
      setPerson(sessionStorage.getItem(key + ".person") || "");
      setHydrated(true);
    }, 0);
    window.addEventListener("storage", sync);
    const timer = setInterval(sync, 1000);
    return () => {
      window.removeEventListener("storage", sync);
      clearInterval(timer);
      clearTimeout(initTimer);
    };
  }, []);
  async function change(action: (next: State) => void, success: string) {
    try {
      await navigator.locks.request(key, () => {
        const next = read();
        expire(next, Date.now());
        action(next);
        localStorage.setItem(key, JSON.stringify(next));
        set(next);
      });
      setNotice(success);
      return true;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Không thể lưu thay đổi.");
      return false;
    }
  }
  function nav(v: View) {
    setScan(false);
    setView(v);
    setNotice("");
    setDetail("");
  }
  function login() {
    sessionStorage.setItem(key + ".login", "1");
    setUser(true);
    setNotice("Đã vào tài khoản người mua mẫu.");
  }
  const meal = s.meals.find((m) => m.id === detail);
  const active = s.people.find((p) => p.code === person && p.status === "active" && p.until > clock);
  const own = !user ? [] : s.orders.filter((o) => o.person === (active?.code || ""));
  const list = s.meals
    .filter((m) => (m.name + " Tiệm bánh Mây").toLocaleLowerCase("vi").includes(q.toLocaleLowerCase("vi")))
    .sort((a, b) => (sort ? price(a) - price(b) : 0));
  return (
    <div className="meal-demo">
      <header>
        <Link href="/" className="wordmark" onClick={() => nav("Khám phá")}>
          FoodSave
        </Link>
        <span>Chế độ demo local</span>
        <Link href="/dieu-phoi">Điều phối thực phẩm ↗</Link>
      </header>
      <nav aria-label="Chọn màn hình demo">
        {views.map((v) => (
          <button aria-current={view === v ? "page" : undefined} key={v} onClick={() => nav(v)}>
            {v}
          </button>
        ))}
      </nav>
      <main>
        {notice && (
          <p role="status" className="feedback">
            {notice}
          </p>
        )}
        {view === "Khám phá" && (
          <>
            <div className="intro">
              <div>
                <small>TIỆM BÁNH MÂY · TP.HCM</small>
                <h1>{active ? "Suất treo hôm nay" : "Suất ngon cuối ngày"}</h1>
                <p>
                  {active
                    ? "Chọn một suất được hỗ trợ trong ngày."
                    : "Chọn món còn tại quán và ghé nhận trong khung giờ hẹn."}
                </p>
              </div>
            </div>
            <div className="filters">
              <input
                aria-label="Tìm món hoặc quán"
                placeholder="Tìm món hoặc quán"
                value={q}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button onClick={() => setSort(!sort)} aria-pressed={sort}>
                Giá thấp nhất {sort ? "✓" : ""}
              </button>
            </div>
            <div className="meal-grid">
              {list.map((m) => (
                <article key={m.id}>
                  <Image src={"/images/" + m.photo} alt={m.name} width={640} height={360} />
                  <div>
                    <small>Tiệm bánh Mây · {m.time}</small>
                    <h2>{m.name}</h2>
                    <strong>{active ? "0 đ" : money(price(m))}</strong>{" "}
                    {!active && <del>{money(m.original)}</del>}
                    <p>Còn {active ? m.aid : m.stock - m.aid} suất</p>
                    <button onClick={() => setDetail(m.id)}>Xem suất</button>
                  </div>
                </article>
              ))}
            </div>
            {!list.length && <p>Chưa có món phù hợp.</p>}
            {meal && (
              <dialog open className="sheet" aria-label="Chi tiết suất">
                <button onClick={() => setDetail("")}>Đóng</button>
                <h2>{meal.name}</h2>
                <p>Tiệm bánh Mây · Quận 3, TP.HCM (quán mẫu)</p>
                <p>
                  Nhận {meal.time} · {meal.allergy}
                </p>
                <form
                  onSubmit={async (e) => {
                    const f = fields(e);
                    if (!user && !otp) {
                      setOtp(true);
                      return;
                    }
                    if (!user && f.otp !== "123456") {
                      setNotice("Nhập OTP demo 123456.");
                      return;
                    }
                    if (!user) {
                      login();
                    }
                    if (
                      await change(
                        (n) =>
                          order(
                            n,
                            meal.id,
                            active ? 1 : Number(f.qty),
                            f.gift === "on",
                            active?.code || "",
                            Date.now(),
                          ),
                        "Đã tạo đơn.",
                      )
                    ) {
                      setHistory(false);
                      setView("Đơn của tôi");
                      setDetail("");
                    }
                  }}
                >
                  {!active && (
                    <>
                      <label>
                        Số lượng
                        <input name="qty" type="number" min="1" defaultValue="1" required />
                      </label>
                      <label>
                        <input type="checkbox" name="gift" /> Góp thêm 1.000 đ vào quỹ
                      </label>
                    </>
                  )}
                  {!user && otp && (
                    <label>
                      OTP demo · nhập 123456
                      <input name="otp" inputMode="numeric" required />
                    </label>
                  )}
                  <button disabled={!hydrated}>
                    {!user ? "Đăng nhập bằng tài khoản mẫu" : active ? "Nhận suất 0 đ" : "Đặt suất"}
                  </button>
                </form>
                {notice && <p role="status">{notice}</p>}
              </dialog>
            )}
            <section>
              <h2>Quỹ Suất treo</h2>
              <label>
                Mục tiêu demo 500.000 đ <progress max={500000} value={s.fund} />
              </label>
              <p>
                {money(s.fund)} trong quỹ · {s.orders.filter((o) => o.aid && o.status === "done").length} suất
                đã phát
              </p>
              <button
                onClick={() =>
                  change((n) => {
                    n.fund += 10000;
                    n.events.unshift("Góp trực tiếp 10.000 đ");
                  }, "Đã ghi khoản góp mô phỏng.")
                }
              >
                Góp 10.000 đ (demo)
              </button>
            </section>
            <details>
              <summary>Tôi nhận món như thế nào?</summary>Đến quán trong giờ nhận, mở Đơn của tôi và đưa mã
              nhận món.
            </details>
            <p>
              <Link href="/onboarding">Đăng ký đối tác</Link> · <Link href="/privacy">Bảo mật</Link> ·{" "}
              <Link href="/terms">Điều khoản</Link> · <a href={"mailto:" + SUPPORT_EMAIL}>Liên hệ</a>
            </p>
          </>
        )}
        {view === "Đơn của tôi" && (
          <>
            <h1>Đơn của tôi</h1>
            <button aria-pressed={!history} onClick={() => setHistory(false)}>
              Đang xử lý
            </button>{" "}
            <button aria-pressed={history} onClick={() => setHistory(true)}>
              Lịch sử
            </button>
            {!own.length && <p>Bạn chưa có đơn ở chế độ này.</p>}
            {own
              .filter((o) =>
                history ? !["pending", "ready"].includes(o.status) : ["pending", "ready"].includes(o.status),
              )
              .map((o) => (
                <section key={o.code}>
                  <small>{statuses[o.status]}</small>
                  <h2>{s.meals.find((m) => m.id === o.meal)?.name}</h2>
                  <p>
                    {o.quantity} suất · {o.day} · Tiệm bánh Mây
                  </p>
                  {!o.aid && <p>{money(o.total + o.gift)}</p>}
                  {o.status === "pending" && (
                    <>
                      <p>Còn {Math.max(0, Math.ceil((o.expires - clock) / 1000))} giây giữ đơn</p>
                      <QR value={"DEMO-PAY:" + o.code} />
                      <button onClick={() => change((n) => pay(n, o.code), "Đã xác nhận tiền mô phỏng.")}>
                        Mô phỏng SePay xác nhận
                      </button>
                      <button
                        onClick={() =>
                          change((n) => {
                            const a = n.orders.find((x) => x.code === o.code);
                            if (a) release(n, a, "cancelled");
                          }, "Đã xử lý hủy đơn.")
                        }
                      >
                        Hủy đơn
                      </button>
                    </>
                  )}
                  {o.status === "ready" && (
                    <>
                      <QR value={o.code} />
                      <p>
                        Mã nhận món <code>{o.code}</code>
                      </p>
                      <button onClick={() => navigator.clipboard.writeText(o.code)}>Sao chép mã</button>
                    </>
                  )}
                </section>
              ))}
          </>
        )}
        {view === "Hồ sơ" && (
          <>
            <h1>Hồ sơ</h1>
            <p>
              {user ? "Tài khoản demo · " : ""}
              {active ? "Đang ở chế độ nhận hỗ trợ" : "Chế độ người mua"}
            </p>
            <form
              onSubmit={async (e) => {
                const f = fields(e);
                let valid = false;
                const code = f.code.trim().toUpperCase();
                if (
                  await change((n) => {
                    if (n.locked > Date.now()) throw Error("Tạm khóa. Thử lại sau 5 phút.");
                    valid = n.people.some(
                      (p) => p.code === code && p.status === "active" && p.until > Date.now(),
                    );
                    n.attempts = valid ? 0 : n.attempts + 1;
                    if (n.attempts >= 5) {
                      n.locked = Date.now() + 300000;
                      n.attempts = 0;
                    }
                  }, "")
                ) {
                  if (valid) {
                    login();
                    setPerson(code);
                    sessionStorage.setItem(key + ".person", code);
                    setView("Khám phá");
                  }
                  setNotice(valid ? "Đã mở chế độ nhận hỗ trợ." : "Mã chưa hợp lệ.");
                }
              }}
            >
              <label>
                Mã tổ chức giới thiệu
                <input name="code" required />
              </label>
              <button>Kích hoạt</button>
            </form>
            {active && (
              <p>
                Có hiệu lực đến {day(active.until)} ·{" "}
                {own.some((o) => o.day === day(clock)) ? "Hôm nay đã cấp suất" : "Hôm nay còn quyền nhận"}
              </p>
            )}
            <button
              onClick={() => {
                setPerson("");
                sessionStorage.removeItem(key + ".person");
                login();
              }}
            >
              Dùng chế độ người mua
            </button>
          </>
        )}
        {view === "Quán" && (
          <>
            <h1>Tiệm bánh Mây</h1>
            <p>Ví khả dụng {money(s.wallet)}</p>
            <details>
              <summary>Yêu cầu rút tiền (mô phỏng)</summary>
              <form
                onSubmit={(e) => {
                  const f = fields(e);
                  const amount = Number(f.amount);
                  if (!window.confirm("Xác nhận yêu cầu rút " + money(amount) + "?")) return;
                  void change((n) => {
                    if (!Number.isSafeInteger(amount) || amount < 10000 || amount > n.wallet)
                      throw Error("Kiểm tra số dư và mức rút tối thiểu demo 10.000 đ.");
                    n.wallet -= amount;
                    (n.withdrawals ??= []).unshift({
                      id: crypto.randomUUID(),
                      amount,
                      status: "pending",
                      reference: "",
                    });
                    n.events.unshift("Quán yêu cầu rút " + money(amount));
                  }, "Đã gửi yêu cầu rút.");
                }}
              >
                <label>
                  Số tiền (tối thiểu demo 10.000 đ)
                  <input required name="amount" min={10000} type="number" />
                </label>
                <button>Gửi yêu cầu rút</button>
              </form>
            </details>
            <form
              onSubmit={(e) => {
                const f = fields(e);
                void change((n) => {
                  if (+f.aid > +f.stock) throw Error("Suất treo vượt tổng số suất.");
                  n.meals.unshift({
                    id: crypto.randomUUID(),
                    name: f.name,
                    original: +f.original,
                    cost: +f.cost,
                    stock: +f.stock,
                    aid: +f.aid,
                    time: f.time,
                    allergy: f.allergy,
                    photo: "banh-mi.jpg",
                  });
                }, "Đã đăng suất lên trang chủ.");
              }}
            >
              <h2>Đăng suất cuối ngày</h2>
              <p>
                Giá giải cứu {money(estimate)} · Phí {money(Math.round(estimate * 0.1))} · Thực nhận{" "}
                {money(estimate - Math.round(estimate * 0.1))}
              </p>
              {[
                ["name", "Tên món", "Bánh mì mới"],
                ["original", "Giá gốc", "40000"],
                ["cost", "Giá vốn", "16000"],
                ["stock", "Tổng số suất", "5"],
                ["aid", "Dành cho suất treo", "2"],
                ["time", "Giờ nhận", "17:00–20:00"],
                ["allergy", "Lưu ý dị ứng", "Có chứa lúa mì"],
              ].map(([k, l, v], i) => (
                <label key={k}>
                  {l}
                  <input
                    required
                    name={k}
                    type={i > 0 && i < 5 ? "number" : "text"}
                    min={k === "aid" ? 0 : 1}
                    onChange={(e) => {
                      const form = e.currentTarget.form;
                      if (form) {
                        const data = new FormData(form);
                        setEstimate(
                          Math.max(Math.round(Number(data.get("original")) / 2), Number(data.get("cost"))),
                        );
                      }
                    }}
                    defaultValue={v}
                  />
                </label>
              ))}
              <button>Đăng suất</button>
            </form>
            <form
              onSubmit={(e) => {
                const f = fields(e);
                void change((n) => deliver(n, f.code), "Đã giao suất và cập nhật ví.");
              }}
            >
              <h2>Giao suất</h2>
              <button type="button" onClick={() => setScan(true)}>
                Quét QR nhận món
              </button>
              {scan && (
                <Scanner
                  accept={(text) => (/^[0-9A-F-]{36}$/i.test(text) ? text : null)}
                  onResult={(value) => {
                    setHandover(value);
                    setScan(false);
                  }}
                  onUseCode={() => setScan(false)}
                  rejectMessage="Hãy quét QR nhận món."
                />
              )}
              <label>
                Mã nhận món
                <input value={handover} onChange={(e) => setHandover(e.target.value)} required name="code" />
              </label>
              <button>Xác nhận giao</button>
            </form>
            <p>
              {s.orders.filter((o) => o.status === "ready").length} đơn chờ nhận ·{" "}
              {s.orders.filter((o) => o.status === "done").length} đã giao
            </p>
          </>
        )}
        {view === "Tổ chức" && (
          <>
            <h1>Người được giới thiệu</h1>
            <form
              onSubmit={(e) => {
                const f = fields(e);
                void change((n) => {
                  n.people.unshift({
                    alias: f.alias,
                    area: f.area,
                    code: crypto.randomUUID().slice(0, 8).toUpperCase(),
                    status: "pending",
                    until: 0,
                  });
                }, "Đã gửi Admin duyệt.");
              }}
            >
              <label>
                Ký hiệu nhận diện
                <input required name="alias" />
              </label>
              <label>
                Khu vực
                <input required name="area" />
              </label>
              <label>
                <input required type="checkbox" /> Đã xác nhận tiêu chí hỗ trợ
              </label>
              <button>Gửi duyệt</button>
            </form>
          </>
        )}
        {(view === "Quán" || view === "Admin") &&
          (s.withdrawals || []).map((w) => (
            <section key={w.id}>
              <h3>Rút {money(w.amount)}</h3>
              <p>
                {w.status === "pending" ? "Chờ xử lý" : w.status === "sent" ? "Đã chuyển" : "Bị từ chối"}{" "}
                {w.reference}
              </p>
              {view === "Admin" && w.status === "pending" && (
                <form
                  onSubmit={(e) => {
                    const f = fields(e);
                    if (!window.confirm("Xác nhận kết quả rút tiền mô phỏng?")) return;
                    void change((n) => {
                      const entry = n.withdrawals?.find((x) => x.id === w.id);
                      if (entry?.status !== "pending") throw Error("Yêu cầu đã xử lý.");
                      entry.status = f.result === "sent" ? "sent" : "rejected";
                      entry.reference = f.ref;
                      if (entry.status === "rejected") n.wallet += entry.amount;
                      n.events.unshift("Xử lý rút tiền · " + entry.reference);
                    }, "Đã lưu kết quả.");
                  }}
                >
                  <label>
                    Kết quả
                    <select name="result">
                      <option value="sent">Đã chuyển</option>
                      <option value="rejected">Từ chối</option>
                    </select>
                  </label>
                  <label>
                    Mã giao dịch hoặc lý do từ chối
                    <input name="ref" required />
                  </label>
                  <button>Xác nhận kết quả</button>
                </form>
              )}
            </section>
          ))}
        {view === "Admin" && (
          <>
            <h1>Quản trị FoodSave</h1>
            <h2>Quỹ Suất treo · {money(s.fund)}</h2>
            <p>{s.orders.filter((o) => o.status === "done" && o.aid).length} suất hỗ trợ đã phát</p>
            {s.events.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
            <details>
              <summary>Đơn và giao dịch demo ({s.orders.length})</summary>
              {s.orders.map((o) => (
                <p key={o.code}>
                  {o.code.slice(0, 8)} · {o.aid ? "Suất treo" : money(o.total)} · {statuses[o.status]}
                </p>
              ))}
            </details>
            <h2>Hồ sơ người nhận</h2>
          </>
        )}
        {(view === "Admin" || view === "Tổ chức") &&
          s.people.map((p) => (
            <section
              className="referral-card"
              key={p.code}
              onClick={(e) => {
                document
                  .querySelectorAll(".print-selected")
                  .forEach((el) => el.classList.remove("print-selected"));
                e.currentTarget.classList.add("print-selected");
              }}
            >
              <h3>
                {p.alias} · {p.area}
              </h3>
              <p>
                {p.status === "pending"
                  ? "Chờ duyệt"
                  : p.status === "revoked"
                    ? "Đã thu hồi"
                    : "Có hiệu lực đến " + day(p.until)}
              </p>
              {p.status === "pending" && view === "Admin" && (
                <button
                  onClick={() =>
                    change((n) => {
                      const a = n.people.find((x) => x.code === p.code)!;
                      const d = new Date();
                      d.setMonth(d.getMonth() + 3);
                      a.status = "active";
                      a.until = d.getTime();
                      n.events.unshift("Duyệt hồ sơ " + a.alias);
                    }, "Đã cấp mã.")
                  }
                >
                  Duyệt và cấp mã
                </button>
              )}
              {p.status === "active" && (
                <>
                  <code>{p.code}</code>
                  <button
                    onClick={(e) => {
                      document
                        .querySelectorAll(".print-selected")
                        .forEach((el) => el.classList.remove("print-selected"));
                      e.currentTarget.closest("section")?.classList.add("print-selected");
                      window.print();
                    }}
                  >
                    In thẻ
                  </button>
                  <button
                    onClick={() =>
                      change((n) => {
                        const a = n.people.find((x) => x.code === p.code)!;
                        const d = new Date(Math.max(Date.now(), a.until));
                        d.setMonth(d.getMonth() + 3);
                        a.until = d.getTime();
                        n.events.unshift("Gia hạn mã " + a.alias);
                      }, "Đã gia hạn 3 tháng.")
                    }
                  >
                    Gia hạn
                  </button>{" "}
                  <button onClick={() => navigator.clipboard.writeText(p.code)}>Sao chép mã</button>
                  <p>
                    Đã nhận {s.orders.filter((o) => o.person === p.code && o.status === "done").length} suất
                  </p>
                  <form
                    onSubmit={(e) => {
                      const f = fields(e);
                      void change((n) => {
                        n.people.find((x) => x.code === p.code)!.status = "revoked";
                        n.events.unshift("Thu hồi mã · " + f.reason);
                      }, "Đã thu hồi.");
                    }}
                  >
                    <input required aria-label="Lý do thu hồi" name="reason" placeholder="Lý do thu hồi" />
                    <button>Thu hồi</button>
                  </form>
                </>
              )}
            </section>
          ))}
        {view === "Admin" && (
          <button
            onClick={() => {
              if (window.confirm("Khôi phục dữ liệu demo trên trình duyệt này?"))
                void change((n) => Object.assign(n, initial()), "Đã khôi phục dữ liệu mẫu.");
            }}
          >
            Khôi phục dữ liệu demo
          </button>
        )}
      </main>
    </div>
  );
}
