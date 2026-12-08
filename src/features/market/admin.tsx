"use client";
import Link from "next/link";
import { useState } from "react";
import { Form, Field, values } from "./forms";
import { money, time, labels, vietnamDay, payoutStatus, type Market, type Command } from "./types";
import type { ReactElement } from "react";

const paymentLabels: Record<Market["payments"][number]["resolution"], string> = {
  matched: "Đã khớp",
  refunded: "Đã hoàn tiền",
  unknown_reference: "Thiếu hoặc sai mã đơn",
  wrong_amount: "Sai số tiền",
  late: "Tiền đến sau khi đơn hết hạn hoặc bị hủy",
  already_paid: "Đơn đã thanh toán",
  unmatched: "Chờ đối soát",
};

export function Admin({ s, run, now }: { s: Market; run: Command; now: number }): ReactElement {
  const [adminTab, setAdminTab] = useState<"referrals" | "fund" | "orders" | "payouts" | "config">("fund");
  const [month, setMonth] = useState(() => vietnamDay(now).slice(0, 7));
  const fund = s.ledger.filter((l) => !l.org && vietnamDay(l.at).startsWith(month));
  const served = fund.filter((l) => l.kind === "support").length;
  const [exceptionsOnly, setExceptionsOnly] = useState(true);
  const pendingPeople = s.people.filter((p) => p.status === "pending");
  const pendingPayouts = s.payouts.filter((w) => w.status === "pending");
  const exceptionPayments = s.payments.filter((t) => !["matched", "refunded"].includes(t.resolution));
  function download(): void {
    const csv = [
      ["Ngày", "Loại", "Số tiền (VND)", "Mã đơn", "Suất đã giao"],
      ...fund.map((l) => [time(l.at), labels[l.kind], l.amount, l.order_id, l.kind === "support" ? 1 : 0]),
      [month, "Tổng suất đã giao", "", "", served],
    ]
      .map((r) => r.map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"').join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "Quy-suat-treo-" + month + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">Điều hành Chợ Suất cuối ngày & Quỹ Suất treo</h2>
          <p className="text-sm text-ink-muted">
            Số dư Quỹ hiện tại: <strong className="text-ink">{money(s.fund)}</strong> · {pendingPeople.length}{" "}
            hồ sơ chờ cấp mã · {pendingPayouts.length} yêu cầu rút tiền chờ xử lý.
          </p>
        </div>
        <Link
          href="/admin/reviews?view=partner_apps"
          className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-primary hover:bg-muted"
        >
          Duyệt đăng ký đối tác →
        </Link>
      </div>

      <div role="tablist" aria-label="Phân mục quản trị chợ" className="flex flex-wrap gap-2 border-b pb-3">
        {[
          { id: "fund" as const, label: `Quỹ Suất treo (${money(s.fund)})` },
          { id: "referrals" as const, label: `Duyệt mã hỗ trợ (${pendingPeople.length})` },
          { id: "orders" as const, label: `Đơn & SePay (${exceptionPayments.length} cần xử lý)` },
          { id: "payouts" as const, label: `Rút tiền quán (${pendingPayouts.length})` },
          { id: "config" as const, label: "Cấu hình & Nhật ký" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={adminTab === item.id}
            onClick={() => setAdminTab(item.id)}
            style={
              adminTab === item.id
                ? { background: "#0E5B60", color: "#F9F6EC", borderColor: "#0E5B60" }
                : { background: "#FFFFFF", color: "#13261E", borderColor: "#D8D2C2" }
            }
            className="min-h-10 cursor-pointer rounded-md border px-3.5 py-2 text-sm font-semibold transition-colors"
          >
            {item.label}
          </button>
        ))}
      </div>

      {adminTab === "referrals" && (
        <div className="space-y-3">
          <h2>Hồ sơ giới thiệu chờ duyệt ({pendingPeople.length})</h2>
          {pendingPeople.length === 0 && (
            <p className="text-sm text-ink-muted">Không có hồ sơ giới thiệu nào đang chờ duyệt.</p>
          )}
          {pendingPeople.map((p) => (
            <section key={p.id}>
              <h3>
                {p.alias} · {p.area}
              </h3>
              <button onClick={() => run("approve", { id: p.id })}>Duyệt cấp mã</button>
              <Form submit="Trả lại" run={(f) => run("return", { id: p.id, ...values(f) })}>
                <Field name="reason" label="Lý do" />
              </Form>
            </section>
          ))}
        </div>
      )}

      {adminTab === "fund" && (
        <div className="space-y-4">
          <h2>Quỹ Suất treo · {money(s.fund)}</h2>
          <label>
            Tháng báo cáo
            <input type="month" required value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
          <p>
            {served} suất đã phát trong tháng · Tổng thu{" "}
            {money(fund.filter((l) => l.amount > 0).reduce((v, l) => v + l.amount, 0))} (Góp trực tiếp{" "}
            {money(fund.filter((l) => l.kind === "direct").reduce((v, l) => v + l.amount, 0))} · Góp 1k thanh
            toán {money(fund.filter((l) => l.kind === "roundup").reduce((v, l) => v + l.amount, 0))}) · Tổng
            chi {money(-fund.filter((l) => l.amount < 0).reduce((v, l) => v + l.amount, 0))}
          </p>
          <button onClick={download}>Tải báo cáo CSV</button>
          {fund.length > 0 && (
            <details>
              <summary>
                Chi tiết giao dịch quỹ tháng {month} ({fund.length})
              </summary>
              {fund.map((l) => (
                <p key={l.id}>
                  {time(l.at)} · {labels[l.kind]} · {l.amount >= 0 ? "+" : ""}
                  {money(l.amount)}
                </p>
              ))}
            </details>
          )}
        </div>
      )}

      {adminTab === "orders" && (
        <div className="space-y-4">
          <h2>Đơn và đối soát</h2>
          {s.orders.map((o) => (
            <details key={o.id}>
              <summary>
                {o.name || "Góp quỹ"} · {labels[o.status]} · {money(o.total + o.gift)}
              </summary>
              <p>
                {o.id} · {o.payref}
              </p>
              {!o.support && o.name && ["ready", "overdue"].includes(o.status) && (
                <Form
                  confirm="Xác nhận đã chuyển tiền hoàn cho khách?"
                  submit="Ghi nhận đã hoàn tiền"
                  run={(f) => run("refund", { id: o.id, ...values(f) })}
                >
                  <Field name="reason" label="Mã giao dịch hoàn tiền" />
                </Form>
              )}
            </details>
          ))}
          <h3>Giao dịch SePay</h3>
          <label>
            <input
              type="checkbox"
              checked={exceptionsOnly}
              onChange={(e) => setExceptionsOnly(e.target.checked)}
            />
            Chỉ hiện giao dịch cần xử lý
          </label>
          {s.payments
            .filter((t) => !exceptionsOnly || !["matched", "refunded"].includes(t.resolution))
            .map((t) => (
              <section key={t.id}>
                SePay #{t.id} · {time(t.at)} · {t.bank_ref} · {money(t.amount)} · {t.ref} ·{" "}
                {paymentLabels[t.resolution]} {t.refund_reference && `· Mã hoàn ${t.refund_reference}`}
                {!t.matched && t.resolution !== "refunded" && (
                  <>
                    {["unmatched", "unknown_reference"].includes(t.resolution) && (
                      <Form
                        submit="Khớp giao dịch"
                        confirm="Xác nhận khớp tiền với đơn đã chọn?"
                        run={(f) => run("match", { payment: t.id, ...values(f) })}
                      >
                        <label>
                          Đơn chờ thanh toán
                          <select required name="id">
                            <option value="">Chọn đơn</option>
                            {s.orders
                              .filter(
                                (o) =>
                                  o.status === "pending" &&
                                  Date.parse(o.expires) > now &&
                                  o.total + o.gift === t.amount,
                              )
                              .map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.payref}
                                </option>
                              ))}
                          </select>
                        </label>
                      </Form>
                    )}
                    <Form
                      submit="Ghi nhận đã hoàn giao dịch"
                      confirm={`Xác nhận ngân hàng đã hoàn toàn bộ ${money(t.amount)} cho giao dịch này?`}
                      run={(f) => run("refund_transfer", { payment: t.id, ...values(f) })}
                    >
                      <Field name="reason" label="Mã giao dịch hoàn tiền" />
                    </Form>
                  </>
                )}
              </section>
            ))}
        </div>
      )}

      {adminTab === "payouts" && (
        <div className="space-y-3">
          <h2>Yêu cầu rút tiền ({s.payouts.length})</h2>
          {s.payouts.length === 0 && <p className="text-sm text-ink-muted">Chưa có yêu cầu rút tiền nào.</p>}
          {s.payouts.map((w) => (
            <section key={w.id}>
              {money(w.amount)} · {payoutStatus(w.status)} · Hạn {time(w.deadline)}
              {Date.parse(w.resolved_at ?? new Date(now).toISOString()) > Date.parse(w.deadline) &&
                " · Quá hạn"}
              {w.approved_at && (
                <p>
                  Đã duyệt lúc {time(w.approved_at)} · {w.approved_by}
                </p>
              )}
              {w.reference && (
                <p>
                  {w.status === "sent" ? "Mã chuyển" : "Lý do từ chối"} · {w.reference}
                </p>
              )}
              <p>
                {w.destination.bank} · {w.destination.account} · {w.destination.holder}
              </p>
              {w.status === "pending" && (
                <>
                  {w.approved_at ? (
                    <Form
                      submit="Ghi nhận đã chuyển"
                      confirm="Xác nhận ngân hàng đã chuyển đúng số tiền?"
                      run={(f) => run("payout", { id: w.id, result: "sent", ...values(f) })}
                    >
                      <Field name="reason" label="Mã giao dịch ngân hàng" />
                    </Form>
                  ) : (
                    <Form
                      submit="Duyệt yêu cầu rút"
                      confirm="Xác nhận duyệt yêu cầu rút này?"
                      run={() => run("approve_payout", { id: w.id })}
                    />
                  )}
                  <Form
                    submit="Từ chối yêu cầu rút"
                    confirm="Xác nhận từ chối và trả số tiền đang giữ về ví?"
                    run={(f) => run("payout", { id: w.id, result: "rejected", ...values(f) })}
                  >
                    <Field name="reason" label="Lý do từ chối" />
                  </Form>
                </>
              )}
            </section>
          ))}
        </div>
      )}

      {adminTab === "config" && (
        <div className="space-y-4">
          <Form
            title="Cấu hình hệ thống"
            submit="Lưu cấu hình"
            confirm="Áp dụng cấu hình cho các giao dịch mới?"
            run={(f) => run("config", values(f))}
          >
            {Object.entries(s.config).map(([k, v]) => (
              <Field
                key={k}
                name={k}
                label={
                  {
                    fee: "Phí nền tảng (%)",
                    ratio: "Tỷ lệ giá giải cứu (%)",
                    minimum: "Mức rút tối thiểu",
                    hold: "Giữ đơn (phút)",
                    months: "Hiệu lực mã (tháng)",
                  }[k] || k
                }
                type="number"
                value={v}
              />
            ))}
          </Form>
          <details open>
            <summary>Nhật ký thao tác chợ ({s.audit.length})</summary>
            {s.audit.map((a) => (
              <p key={a.id}>
                {time(a.at)} · {a.actor ?? "Hệ thống"} · {a.action} · {a.target}
              </p>
            ))}
          </details>
        </div>
      )}
    </div>
  );
}
