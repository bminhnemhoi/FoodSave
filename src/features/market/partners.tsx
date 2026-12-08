"use client";
import { useState } from "react";
import type { ReactElement } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import { LocationPicker } from "@/features/locations/components/location-picker";
import type { LocationValue } from "@/features/locations/schemas";
import { Field, Form, values } from "./forms";
import {
  labels,
  money,
  time,
  vietnamDay,
  vietnamDateTime,
  vietnamTimestamp,
  deliveryPreview,
  payoutStatus,
  type Market,
  type Meal,
  type Command,
} from "./types";
import type { z } from "zod";
const Scanner = dynamic(() => import("@/components/qr/qr-scanner"), { ssr: false });
export function Store({
  s,
  org,
  run,
  now,
}: {
  now: number;
  s: Market;
  org: Market["orgs"][number];
  run: Command;
}): ReactElement {
  const [tab, setTab] = useState<"publish" | "manage" | "deliver" | "wallet">("publish");
  const [copy, setCopy] = useState<Meal>(),
    [scan, setScan] = useState(false),
    [token, setToken] = useState(""),
    [preview, setPreview] = useState<z.infer<typeof deliveryPreview> & { code: string }>(),
    [pricing, setPricing] = useState<{ original: number; cost: number }>({ original: 0, cost: 0 }),
    [pickedLoc, setPickedLoc] = useState<LocationValue | null>(null),
    [imageName, setImageName] = useState("");
  const estimate =
    pricing.original > 0 ? Math.max(pricing.cost, Math.round((pricing.original * s.config.ratio) / 100)) : 0;
  const costExceedsOriginal = pricing.original > 0 && pricing.cost > pricing.original;
  const meals = s.meals.filter((m) => m.org === org.id),
    orders = s.orders.filter((o) => o.org === org.id),
    ledger = s.ledger.filter((l) => l.org === org.id),
    account = s.accounts.find((a) => a.org === org.id);
  const yesterday = vietnamDay(now - 86_400_000);
  const today = vietnamDay(now);
  const previousMeals = meals.filter((meal) => vietnamDay(meal.created) === yesterday);
  const awaiting = new Set(
    orders.filter((order) => ["pending", "ready"].includes(order.status)).map((order) => order.meal),
  );
  async function previewToken(code: string): Promise<void> {
    setPreview(undefined);
    const { data, error } = await createClient().rpc("meal_action", {
      action: "preview_delivery",
      p: { org: org.id, code, op: crypto.randomUUID() },
    });
    if (error) throw Error("Mã không dùng được tại quán hoặc ngoài giờ nhận.");
    setPreview({ ...deliveryPreview.parse(data), code });
  }
  const todayReadyCount = orders.filter(
    (o) =>
      o.status === "ready" &&
      Boolean(o.starts && o.ends && vietnamDay(o.starts) <= today && vietnamDay(o.ends) >= today),
  ).length;
  const walletBalance = ledger.reduce((sum, l) => sum + l.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">{org.name}</h2>
          <p className="text-sm text-ink-muted">
            Quản lý suất ăn cuối ngày, suất treo 0đ, quét QR giao món và ví rút tiền.
          </p>
        </div>
        <Link
          href="/store/settings"
          className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-primary hover:bg-muted"
        >
          Hồ sơ quán & chi nhánh
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="Phân mục suất cuối ngày"
        className="grid grid-cols-2 gap-2 border-b pb-3 sm:flex sm:flex-wrap"
      >
        {[
          { id: "publish" as const, label: "Đăng suất mới" },
          { id: "manage" as const, label: `Quản lý suất (${meals.length})` },
          { id: "deliver" as const, label: `Giao suất & QR (${todayReadyCount})` },
          ...(org.manager
            ? [{ id: "wallet" as const, label: `Ví & Rút tiền (${money(walletBalance)})` }]
            : []),
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            style={
              tab === item.id
                ? { background: "#0E5B60", color: "#F9F6EC", borderColor: "#0E5B60" }
                : { background: "#FFFFFF", color: "#13261E", borderColor: "#D8D2C2" }
            }
            className="min-h-10 cursor-pointer rounded-md border px-2.5 py-2 text-center text-[13px] font-semibold transition-colors sm:px-3.5 sm:text-left sm:text-sm"
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "publish" && (
        <div className="space-y-4">
          {!!previousMeals.length && (
            <label>
              Sao chép suất hôm qua
              <select
                value={copy?.id ?? ""}
                onChange={(e) => {
                  const source = previousMeals.find((m) => m.id === e.target.value);
                  setCopy(source);
                  setPricing({
                    original: source?.original ?? 0,
                    cost: source?.cost ?? 0,
                  });
                  setPickedLoc(
                    source && source.lat !== null && source.lng !== null
                      ? {
                          lat: source.lat,
                          lng: source.lng,
                          addressLine: source.address,
                          ward: null,
                          city: null,
                          source: "pin",
                        }
                      : null,
                  );
                }}
              >
                <option value="">Chọn món để sao chép</option>
                {previousMeals.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Form
            key={copy?.id || "new"}
            title="Đăng suất dư"
            submit="Đăng suất"
            disabled={costExceedsOriginal}
            run={async (f) => {
              const v = values(f);
              const original = Number(v.original);
              const cost = Number(v.cost);
              const stock = Number(v.stock);
              const aid = Number(v.aid);
              if (!Number.isFinite(original) || original <= 0) throw Error("Giá gốc phải lớn hơn 0 đ.");
              if (!Number.isFinite(cost) || cost < 0) throw Error("Giá vốn không hợp lệ.");
              if (cost > original) throw Error("Giá vốn không được lớn hơn giá gốc.");
              if (!Number.isFinite(stock) || stock < 1) throw Error("Tổng suất phải ít nhất 1.");
              if (!Number.isFinite(aid) || aid < 0 || aid > stock) {
                throw Error("Số suất treo phải từ 0 đến tổng số suất.");
              }
              const addressText = String(v.address || pickedLoc?.addressLine || "").trim();
              const lat = pickedLoc?.lat ?? copy?.lat ?? null;
              const lng = pickedLoc?.lng ?? copy?.lng ?? null;
              if (!addressText || lat === null || lng === null) {
                throw Error("Vui lòng chọn địa chỉ quán và ghim vị trí nhận món trên bản đồ.");
              }
              let photo = copy?.photo || "/images/banh-mi.jpg";
              const file = f.get("image");
              if (file instanceof File && file.size) {
                const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" }[file.type];
                if (!ext || file.size > 5000000) throw Error("Chọn ảnh PNG, JPEG hoặc WebP dưới 5 MB.");
                const bucket = createClient().storage.from("media");
                const path = "org/" + org.id + "/offer/" + crypto.randomUUID() + "." + ext;
                const res = await bucket.upload(path, file);
                if (res.error) throw res.error;
                photo = path;
              }
              return run("publish", {
                ...v,
                address: addressText,
                lat,
                lng,
                photo,
                org: org.id,
                starts: vietnamTimestamp(v.starts),
                ends: vietnamTimestamp(v.ends),
              });
            }}
          >
            <Field name="name" label="Tên món" value={copy?.name} />
            <Field name="category" label="Loại món" value={copy?.category} />
            <Field name="description" label="Mô tả" value={copy?.description} />
            <Field name="allergy" label="Lưu ý dị ứng" value={copy?.allergy} />
            <label className="flex flex-col gap-1.5">
              <span>Ảnh món</span>
              <span className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#a9b5a6] bg-white px-3 py-2 text-sm text-[#20392b] hover:border-[#0E5B60]">
                <span className="min-w-0 truncate text-[#4a5a54]">
                  {imageName || "Chưa chọn tệp (PNG, JPG, WebP ≤ 5 MB)"}
                </span>
                <span className="shrink-0 rounded bg-[#0E5B60] px-2.5 py-1 text-xs font-bold text-[#F9F6EC]">
                  Chọn ảnh
                </span>
              </span>
              <input
                type="file"
                name="image"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => setImageName(e.currentTarget.files?.[0]?.name ?? "")}
              />
            </label>
            <div style={{ display: "grid", gap: 10 }}>
              <LocationPicker
                label="Địa điểm nhận món (tìm địa chỉ hoặc ghim trên bản đồ)"
                defaultValue={pickedLoc}
                onChange={(loc) => setPickedLoc(loc)}
                mapClassName="h-56"
              />
              <Field
                key={pickedLoc?.addressLine ?? copy?.address ?? "addr"}
                name="address"
                label="Địa chỉ hiển thị cho khách"
                value={pickedLoc?.addressLine ?? copy?.address ?? ""}
              />
            </div>
            <div
              onChange={(e) => {
                const data = new FormData(e.currentTarget.closest("form")!);
                const origRaw = Number(data.get("original"));
                const costRaw = Number(data.get("cost"));
                setPricing({
                  original: Number.isFinite(origRaw) && origRaw > 0 ? origRaw : 0,
                  cost: Number.isFinite(costRaw) && costRaw >= 0 ? costRaw : 0,
                });
              }}
            >
              <Field name="original" label="Giá gốc (đ)" type="number" min={1000} value={copy?.original} />
              <Field name="cost" label="Giá vốn (chỉ quán thấy)" type="number" min={0} value={copy?.cost} />
            </div>
            {costExceedsOriginal ? (
              <p role="alert" style={{ color: "#b91c1c", fontWeight: 700, margin: 0 }}>
                Giá vốn không được cao hơn giá gốc. Vui lòng kiểm tra lại.
              </p>
            ) : (
              <p>
                Giá giải cứu <strong>{money(estimate)}</strong> · Phí nền tảng {s.config.fee}%:{" "}
                {money(Math.round((estimate * s.config.fee) / 100))} · Thực nhận bán:{" "}
                <strong>{money(estimate - Math.round((estimate * s.config.fee) / 100))}</strong>
                {pricing.cost > 0 ? ` · Thực nhận suất treo 0đ: ${money(pricing.cost)}` : ""}
              </p>
            )}
            <Field name="stock" label="Tổng suất" type="number" min={1} />
            <Field name="aid" label="Dành cho suất treo" type="number" min={0} value={copy ? undefined : 0} />
            <p>Khung giờ nhận theo giờ Việt Nam.</p>
            <Field
              name="starts"
              label="Bắt đầu nhận"
              type="datetime-local"
              value={copy ? undefined : vietnamDateTime(now)}
            />
            <Field
              name="ends"
              label="Hết giờ nhận"
              type="datetime-local"
              value={copy ? undefined : vietnamDateTime(now + 7200000)}
            />
          </Form>
        </div>
      )}

      {tab === "manage" && (
        <div className="space-y-3">
          <h2>Quản lý suất ({meals.length})</h2>
          {meals.length === 0 && (
            <p className="text-sm text-ink-muted">
              Chưa có suất nào được đăng. Chuyển sang mục Đăng suất mới để tạo.
            </p>
          )}
          {meals.map((m) => {
            const isExpired = Date.parse(m.ends) <= now;
            const statusLabel = m.closed ? "Đã đóng sớm" : isExpired ? "Đã hết giờ" : "Đang mở";
            return (
              <details key={m.id}>
                <summary>
                  {m.name} · {m.stock} suất · {time(m.ends)} · {statusLabel}
                </summary>
                {!m.closed && !isExpired ? (
                  <>
                    <Form
                      submit="Lưu số lượng và giờ nhận"
                      run={(f) =>
                        run("edit", {
                          ...values(f),
                          org: org.id,
                          id: m.id,
                          ...(f.has("starts") ? { starts: vietnamTimestamp(String(f.get("starts"))) } : {}),
                          ends: vietnamTimestamp(String(f.get("ends"))),
                        })
                      }
                    >
                      <Field name="stock" label="Số suất còn" type="number" min={0} value={m.stock} />
                      <Field name="aid" label="Suất treo còn" type="number" min={0} value={m.aid} />
                      {awaiting.has(m.id) ? (
                        <p>Suất có đơn đang chờ. Bạn có thể kéo dài giờ kết thúc.</p>
                      ) : (
                        <Field
                          name="starts"
                          label="Bắt đầu nhận"
                          type="datetime-local"
                          value={vietnamDateTime(m.starts)}
                        />
                      )}
                      <Field
                        name="ends"
                        label="Hết giờ nhận"
                        type="datetime-local"
                        value={vietnamDateTime(m.ends)}
                      />
                    </Form>
                    <button onClick={() => run("close", { org: org.id, id: m.id })}>Đóng bán sớm</button>
                  </>
                ) : (
                  <p>Suất đã kết thúc ({statusLabel}) và không còn chỉnh sửa.</p>
                )}
              </details>
            );
          })}
        </div>
      )}

      {tab === "deliver" && (
        <div className="space-y-4">
          <h2>Giao suất & Quét QR</h2>
          <button onClick={() => setScan(true)}>Quét QR</button>
          {scan && (
            <Scanner
              accept={(v) => (/^[a-f\d-]{36}$/i.test(v) ? v : null)}
              onResult={(v) => {
                setToken(v);
                setPreview(undefined);
                setScan(false);
              }}
              onUseCode={() => setScan(false)}
              rejectMessage="Hãy dùng mã QR nhận suất của FoodSave."
              copy={{
                aim: "Đưa mã QR nhận suất của khách vào khung hình",
                fallbackLabel: "Nhập mã nhận món thủ công",
                fallbackHint: "nhập mã nhận món thủ công vào ô bên dưới",
              }}
            />
          )}
          <Form submit="Đối chiếu mã nhận món" run={(f) => previewToken(String(f.get("token")))}>
            <label>
              Mã nhận món
              <input
                required
                name="token"
                value={token}
                onChange={(e) => {
                  setToken(e.target.value);
                  setPreview(undefined);
                }}
              />
            </label>
          </Form>
          {preview?.code === token && (
            <Form
              title={`${preview.qty} × ${preview.name}${preview.support ? " · Suất treo" : ""}`}
              submit="Giao suất"
              confirm="Xác nhận đã giao món và ghi tiền vào ví?"
              run={async () => {
                if (await run("deliver", { org: org.id, code: token, id: preview.id })) {
                  setToken("");
                  setPreview(undefined);
                }
              }}
            />
          )}
          <Form submit="Kiểm mã suất treo" run={(f) => run("check", { ...values(f), org: org.id })}>
            <Field name="code" label="Mã cá nhân" />
          </Form>
          {["ready", "done"].map((status) => (
            <section key={status}>
              <h3>{labels[status]} hôm nay</h3>
              {orders
                .filter(
                  (o) =>
                    o.status === status &&
                    (status === "done"
                      ? Boolean(o.delivered_at && vietnamDay(o.delivered_at) === today)
                      : Boolean(
                          o.starts && o.ends && vietnamDay(o.starts) <= today && vietnamDay(o.ends) >= today,
                        )),
                )
                .sort((a, b) => (status === "ready" ? Number(b.support) - Number(a.support) : 0))
                .map((o) => (
                  <p key={o.id}>
                    {o.qty} × {o.name} · {o.support ? "Suất treo" : money(o.total)}
                  </p>
                ))}
            </section>
          ))}
        </div>
      )}

      {tab === "wallet" && org.manager && (
        <div className="space-y-4">
          <h2>Ví quán · {money(walletBalance)}</h2>
          {ledger.map((l) => {
            const o = orders.find((x) => x.id === l.order_id);
            return (
              <p key={l.id}>
                {time(l.at)} · {labels[l.kind]} · {money(l.amount)}{" "}
                {o && !o.support && " · Giá " + money(o.total) + " · Phí " + money(o.fee)}
              </p>
            );
          })}
          <Form
            title="Tài khoản nhận tiền"
            submit="Lưu tài khoản"
            confirm="Lưu tài khoản ngân hàng nhận tiền?"
            run={(f) => run("account", { ...values(f), org: org.id })}
          >
            <Field name="bank" label="Ngân hàng" value={account?.bank} />
            <Field name="account" label="Số tài khoản" value={account?.account} />
            <Field name="holder" label="Chủ tài khoản" value={account?.holder} />
          </Form>
          <Form
            submit="Gửi yêu cầu rút"
            confirm="Xác nhận rút từ ví?"
            run={(f) => run("withdraw", { ...values(f), org: org.id })}
          >
            <Field
              name="amount"
              label={"Số tiền · tối thiểu " + money(s.config.minimum)}
              type="number"
              min={s.config.minimum}
            />
          </Form>
          {s.payouts
            .filter((w) => w.org === org.id)
            .map((w) => (
              <p key={w.id}>
                {money(w.amount)} · {payoutStatus(w.status)} · Hạn {time(w.deadline)} {w.reference}
              </p>
            ))}
        </div>
      )}
    </div>
  );
}
function RevokeForm({ id, org, run }: { id: string; org: string; run: Command }): ReactElement {
  const [reason, setReason] = useState("");
  return (
    <Form
      submit="Thu hồi mã"
      confirm="Xác nhận thu hồi mã cá nhân?"
      run={(f) => run("revoke", { ...values(f), org, id })}
    >
      <label>
        Lý do thu hồi
        <select required name="reason_kind" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="">Chọn lý do</option>
          <option value="ineligible">Không còn thuộc diện hỗ trợ</option>
          <option value="requested">Người nhận đề nghị</option>
          <option value="exposed">Mã bị lộ</option>
          <option value="other">Khác</option>
        </select>
      </label>
      {reason === "other" && <Field name="reason" label="Ghi chú lý do" />}
    </Form>
  );
}

export function Charity({
  s,
  org,
  run,
  now,
}: {
  now: number;
  s: Market;
  org: string;
  run: Command;
}): ReactElement {
  const people = s.people.filter((p) => p.org === org);
  const [charityTab, setCharityTab] = useState<"list" | "add">("list");
  const supportedCount = people.filter((p) => p.received > 0).length;
  const activeCount = people.filter(
    (p) => p.status === "active" && (!p.until || Date.parse(p.until) > now),
  ).length;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Quản lý người nhận Suất treo 0đ</h2>
          <p className="text-sm text-ink-muted">
            <strong>{activeCount}</strong> mã đang hiệu lực · <strong>{supportedCount}</strong> người đã nhận
            hỗ trợ · thông tin tối thiểu, không thu giấy tờ tùy thân.
          </p>
        </div>
        <Link
          href="/charity/volunteers"
          className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-primary hover:bg-muted"
        >
          Quản lý tình nguyện viên
        </Link>
      </div>

      <div
        role="tablist"
        aria-label="Phân mục suất treo tổ chức"
        className="flex flex-wrap gap-2 border-b pb-3"
      >
        {[
          { id: "list" as const, label: `Danh sách & Mã suất treo (${people.length})` },
          { id: "add" as const, label: "+ Thêm người được giới thiệu" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={charityTab === item.id}
            onClick={() => setCharityTab(item.id)}
            style={
              charityTab === item.id
                ? { background: "#0E5B60", color: "#F9F6EC", borderColor: "#0E5B60" }
                : { background: "#FFFFFF", color: "#13261E", borderColor: "#D8D2C2" }
            }
            className="min-h-10 cursor-pointer rounded-md border px-3.5 py-2 text-sm font-semibold transition-colors"
          >
            {item.label}
          </button>
        ))}
      </div>

      {charityTab === "add" && (
        <Form
          title="Thêm người được giới thiệu"
          submit="Gửi duyệt"
          run={(f) => run("refer", { ...values(f), org, confirmed: f.get("confirmed") === "on" })}
        >
          <Field name="alias" label="Ký hiệu nhận diện (không ghi CCCD)" />
          <Field name="area" label="Khu vực sinh sống" />
          <label>
            <input required name="confirmed" type="checkbox" />
            Đã xác nhận tiêu chí hỗ trợ
          </label>
        </Form>
      )}

      {charityTab === "list" && (
        <div className="space-y-3">
          {people.length === 0 && (
            <p className="text-sm text-ink-muted">Chưa có hồ sơ người được giới thiệu nào.</p>
          )}
          {people.map((p) => (
            <section className="referral-card" key={p.id}>
              <h3>
                {p.alias} · {p.area}
              </h3>
              <p>
                {p.status === "active" && p.until
                  ? (Date.parse(p.until) <= now
                      ? "Hết hạn"
                      : Date.parse(p.until) < now + 7 * 86400000
                        ? "Sắp hết hạn"
                        : "Đang hiệu lực") +
                    " · " +
                    time(p.until)
                  : { pending: "Chờ duyệt", returned: "Trả lại", revoked: "Đã thu hồi" }[p.status]}{" "}
                {p.reason} · Đã nhận {p.received} suất
              </p>
              {p.status === "returned" && (
                <Form
                  submit="Gửi lại để duyệt"
                  run={(f) =>
                    run("resubmit_referral", {
                      ...values(f),
                      id: p.id,
                      org,
                      confirmed: f.has("confirmed"),
                    })
                  }
                >
                  <Field name="alias" label="Ký hiệu nhận diện" value={p.alias} />
                  <Field name="area" label="Khu vực" value={p.area} />
                  <label>
                    <input type="checkbox" name="confirmed" required /> Đã xác nhận tiêu chí hỗ trợ
                  </label>
                </Form>
              )}
              {p.code && (
                <>
                  {!(p.status === "active" && p.until && Date.parse(p.until) <= now) && (
                    <>
                      <code>{p.code}</code>
                      <button onClick={() => navigator.clipboard.writeText(p.code!)}>Sao chép</button>
                      <button
                        onClick={(e) => {
                          document.querySelector(".print-selected")?.classList.remove("print-selected");
                          e.currentTarget.closest("section")?.classList.add("print-selected");
                          window.print();
                        }}
                      >
                        In thẻ
                      </button>
                    </>
                  )}
                  <button onClick={() => run("renew", { id: p.id, org })}>Gia hạn</button>
                  <RevokeForm id={p.id} org={org} run={run} />
                </>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
