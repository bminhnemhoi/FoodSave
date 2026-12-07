"use client";

import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { FormState } from "../schemas";

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  const success = state.status === "success";
  const Icon = success ? CircleCheck : CircleAlert;
  return (
    <div
      role={success ? "status" : "alert"}
      className={
        success
          ? "flex gap-3 rounded-none border border-l-4 border-[#0E5B60]/30 border-l-[#0E5B60] bg-[#E6F2EF] p-3.5 text-sm text-[#054447]"
          : "flex gap-3 rounded-none border border-l-4 border-danger/30 border-l-danger bg-danger-soft p-3.5 text-sm text-danger"
      }
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>{state.message}</p>
    </div>
  );
}

type TextFieldProps = React.ComponentProps<typeof Input> & {
  label: string;
  name: string;
  error?: string;
  hint?: string;
};

export function TextField({ label, name, error, hint, id, className, ...props }: TextFieldProps) {
  const fieldId = id ?? `f-${name}`;
  const describedBy = [error ? `${fieldId}-error` : null, hint ? `${fieldId}-hint` : null]
    .filter(Boolean)
    .join(" ");
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={fieldId} className="text-[13px] font-bold text-[#13261E]">
        {label}
      </FieldLabel>
      <Input
        id={fieldId}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`rounded-none border-[#C9C2B0] bg-white focus-visible:border-[#0E5B60] ${className ?? ""}`}
        {...props}
      />
      {hint && !error ? (
        <p id={`${fieldId}-hint`} className="text-xs text-[#5A6A64]">
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={`${fieldId}-error`}>{error}</FieldError> : null}
    </Field>
  );
}

export function SubmitButton({ children, pendingText }: { children: React.ReactNode; pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      className="min-h-11 w-full rounded-none bg-[#0E5B60] text-[13px] font-extrabold tracking-[0.06em] text-[#F9F6EC] uppercase hover:bg-[#054447]"
      disabled={pending}
      aria-disabled={pending}
    >
      {pending ? (
        <>
          <Loader2 aria-hidden className="size-4 animate-spin" />
          {pendingText}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
