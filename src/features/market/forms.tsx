"use client";
import { useState, type ReactNode } from "react";
export function Form({
  title,
  submit,
  confirm,
  disabled = false,
  run,
  children,
}: {
  title?: string;
  submit: string;
  confirm?: string;
  disabled?: boolean;
  run: (data: FormData) => Promise<unknown>;
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || disabled || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          await run(data);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Không lưu được thay đổi.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {title && <h3>{title}</h3>}
      {children}
      {error && <p role="alert">{error}</p>}
      <button disabled={busy || disabled}>{busy ? "Đang xử lý…" : submit}</button>
    </form>
  );
}
export function Field({
  name,
  label,
  type = "text",
  value,
  required = true,
  min,
  max,
  step,
}: {
  name: string;
  label: string;
  type?: string;
  value?: string | number;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        defaultValue={value}
        required={required}
        min={min}
        max={max}
        step={type === "number" ? (step ?? "any") : undefined}
      />
    </label>
  );
}
export const values = (f: FormData) =>
  Object.fromEntries(Array.from(f, ([k, v]) => [k, typeof v === "string" ? v : ""]));
