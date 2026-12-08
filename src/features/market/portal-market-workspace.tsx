"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { createClient } from "@/lib/supabase/client";

import { Admin } from "./admin";
import { Charity, Store } from "./partners";
import { dashboard, type Command, type Market } from "./types";

const statusMessage = (msg: string) =>
  msg.includes("no rows") ? "Dữ liệu đã thay đổi hoặc mã không hợp lệ." : msg;

export function PortalMarketWorkspace({
  initial,
  serverNow,
  mode,
  orgId,
}: {
  initial: Market;
  serverNow: number;
  mode: "store" | "charity" | "admin";
  orgId?: string;
}): ReactElement {
  const [s, set] = useState<Market>(initial);
  const [msg, notify] = useState("");
  const [now, setNow] = useState(serverNow);
  const ops = useRef(new Map<string, string>());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    const { data, error } = await createClient().rpc("meal_dashboard");
    if (error) return notify(statusMessage(error.message));
    set(dashboard.parse(data));
    setNow(Date.now());
  }, []);

  const run: Command = useCallback(
    async (action, p = {}) => {
      const key = JSON.stringify([action, p]);
      const op = ops.current.get(key) || crypto.randomUUID();
      ops.current.set(key, op);
      const { data, error } = await createClient().rpc("meal_action", {
        action,
        p: { ...p, op } as never,
      });
      if (error) {
        notify(statusMessage(error.message));
        return false;
      }
      ops.current.delete(key);
      const res = data as { error?: string; valid?: boolean } | null;
      notify(
        res?.error ??
          (typeof res?.valid === "boolean"
            ? res.valid
              ? "Mã hợp lệ."
              : "Mã không hợp lệ."
            : "Đã cập nhật thành công."),
      );
      await load();
      return !res?.error;
    },
    [load],
  );

  const targetOrg = orgId
    ? (s.orgs.find((o) => o.id === orgId && o.kind === mode) ?? s.orgs.find((o) => o.kind === mode))
    : s.orgs.find((o) => o.kind === mode);

  return (
    <div className="meal-demo rounded-xl border bg-surface p-5 shadow-1 sm:p-6">
      {msg && (
        <p role="status" className="feedback mb-4">
          {msg}
        </p>
      )}

      {mode === "admin" ? (
        <Admin s={s} run={run} now={now} />
      ) : targetOrg ? (
        mode === "store" ? (
          <Store s={s} org={targetOrg} run={run} now={now} />
        ) : (
          <Charity s={s} org={targetOrg.id} run={run} now={now} />
        )
      ) : (
        <p className="text-sm text-ink-muted">
          Tài khoản hiện tại chưa được cấp quyền thao tác trực tiếp trên phân hệ chợ suất ăn cho tổ chức này
          (chỉ quản trị/nhân sự toàn hệ thống tổ chức đã duyệt và không bị tạm dừng).
        </p>
      )}
    </div>
  );
}
