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
  const [month, setMonth] = useState(() => vietnamDay(now).slice(0, 7));
  const fund = s.ledger.filter((l) => !l.org && vietnamDay(l.at).startsWith(month));
  const served = fund.filter((l) => l.kind === "support").length;
  const [exceptionsOnly, setExceptionsOnly] = useState(true);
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
    <>
      <h1>Quản trị FoodSave</h1>
      <Link href="/doi-tac">Duyệt đối tác</Link>
      <h2>Hồ sơ giới thiệu</h2>
      {s.people
        .filter((p) => p.status === "pending")
        .map((p) => (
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
      <h2>Quỹ Suất treo · {money(s.fund)}</h2>
      <label>
        Tháng báo cáo
        <input type="month" required value={month} onChange={(e) => setMonth(e.target.value)} />
      </label>
      <p>
        {served} suất đã phát trong tháng · Tổng thu{" "}
        {money(fund.filter((l) => l.amount > 0).reduce((v, l) => v + l.amount, 0))} (Góp trực tiếp{" "}
        {money(fund.filter((l) => l.kind === "direct").reduce((v, l) => v + l.amount, 0))} · Góp 1k thanh toán{" "}
        {money(fund.filter((l) => l.kind === "roundup").reduce((v, l) => v + l.amount, 0))}) · Tổng chi{" "}
        {money(-fund.filter((l) => l.amount < 0).reduce((v, l) => v + l.amount, 0))}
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
      <h2>Yêu cầu rút tiền</h2>
      {s.payouts.map((w) => (
        <section key={w.id}>
          {money(w.amount)} · {payoutStatus(w.status)} · Hạn {time(w.deadline)}
          {Date.parse(w.resolved_at ?? new Date(now).toISOString()) > Date.parse(w.deadline) && " · Quá hạn"}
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
      <details>
        <summary>Nhật ký thao tác</summary>
        {s.audit.map((a) => (
          <p key={a.id}>
            {time(a.at)} · {a.actor ?? "Hệ thống"} · {a.action} · {a.target}
          </p>
        ))}
      </details>
    </>
  );
}
