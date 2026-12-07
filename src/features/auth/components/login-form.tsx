"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

import { signIn } from "../actions";
import { initialFormState, safeNextPath, type FormState } from "../schemas";
import { FormMessage, SubmitButton, TextField } from "./form-bits";

function normalizeVnPhone(raw: string): string {
  const digits = raw.replace(/\s+/g, "").trim();
  if (digits.startsWith("0")) return `+84${digits.slice(1)}`;
  return digits;
}

const PHONE_OTP_ENABLED = process.env.NEXT_PUBLIC_ENABLE_PHONE_OTP === "true";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const router = useRouter();
  const [state, action] = useActionState(signIn, initialFormState);
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpPending, setOtpPending] = useState(false);
  const [otpState, setOtpState] = useState<FormState>(initialFormState);

  async function handleSendOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formatted = normalizeVnPhone(phone);
    if (!/^\+\d{9,15}$/.test(formatted)) {
      setOtpState({
        status: "error",
        message: "Số điện thoại chưa đúng định dạng (ví dụ: 0901234567 hoặc +84901234567).",
      });
      return;
    }
    setOtpPending(true);
    setOtpState(initialFormState);
    try {
      const { error } = await createClient().auth.signInWithOtp({ phone: formatted });
      if (error) {
        setOtpState({
          status: "error",
          message: "Không gửi được mã OTP. Kiểm tra lại số điện thoại hoặc thử đăng nhập bằng email.",
        });
      } else {
        setPhone(formatted);
        setOtpSent(true);
        setOtpState({
          status: "success",
          message: "Đã gửi mã OTP tới số điện thoại của bạn.",
        });
      }
    } finally {
      setOtpPending(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const token = otp.trim();
    if (token.length < 4) {
      setOtpState({ status: "error", message: "Vui lòng nhập mã OTP gồm 6 chữ số." });
      return;
    }
    setOtpPending(true);
    setOtpState(initialFormState);
    try {
      const { error } = await createClient().auth.verifyOtp({
        phone: normalizeVnPhone(phone),
        token,
        type: "sms",
      });
      if (error) {
        setOtpState({ status: "error", message: "Mã OTP không đúng hoặc đã hết hạn." });
      } else {
        router.push(safeNextPath(next));
        router.refresh();
      }
    } finally {
      setOtpPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {PHONE_OTP_ENABLED ? (
        <div
          role="tablist"
          aria-label="Phương thức đăng nhập"
          className="grid grid-cols-2 border border-[#E2DCC9] bg-[#F9F6EC] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={method === "email"}
            onClick={() => setMethod("email")}
            className={`min-h-10 cursor-pointer px-3 text-[13px] font-extrabold tracking-[0.03em] uppercase transition-colors ${
              method === "email"
                ? "border-b-2 border-[#FFBC38] bg-[#0E5B60] text-[#F9F6EC]"
                : "text-[#054447] hover:bg-[#EAE4D4]/70"
            }`}
          >
            Email & mật khẩu
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={method === "phone"}
            onClick={() => setMethod("phone")}
            className={`min-h-10 cursor-pointer px-3 text-[13px] font-extrabold tracking-[0.03em] uppercase transition-colors ${
              method === "phone"
                ? "border-b-2 border-[#FFBC38] bg-[#0E5B60] text-[#F9F6EC]"
                : "text-[#054447] hover:bg-[#EAE4D4]/70"
            }`}
          >
            Số điện thoại (OTP)
          </button>
        </div>
      ) : null}

      {!PHONE_OTP_ENABLED || method === "email" ? (
        <form action={action} className="flex flex-col gap-4" noValidate>
          {notice && state.status === "idle" ? (
            <FormMessage state={{ status: "error", message: notice }} />
          ) : null}
          <FormMessage state={state} />
          <input type="hidden" name="next" value={next ?? ""} />
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            defaultValue={state.values?.email}
            error={state.fieldErrors?.email}
          />
          <TextField
            label="Mật khẩu"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            error={state.fieldErrors?.password}
          />
          <div className="-mt-2 text-right text-sm">
            <Link
              href="/forgot-password"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <SubmitButton pendingText="Đang đăng nhập…">Đăng nhập</SubmitButton>
        </form>
      ) : (
        <div className="flex flex-col gap-4">
          <FormMessage state={otpState} />
          <form onSubmit={handleSendOtp} className="flex flex-col gap-4" noValidate>
            <TextField
              label="Số điện thoại"
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="0901234567"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Button
              type="submit"
              variant={otpSent ? "outline" : "default"}
              className={`min-h-11 rounded-none text-[13px] font-extrabold tracking-[0.06em] uppercase ${
                otpSent
                  ? "border-[#0E5B60] text-[#0E5B60] hover:bg-[#E6F2EF]"
                  : "bg-[#0E5B60] text-[#F9F6EC] hover:bg-[#054447]"
              }`}
              disabled={otpPending}
            >
              {otpPending ? "Đang gửi mã…" : otpSent ? "Gửi lại mã OTP" : "Gửi mã OTP"}
            </Button>
          </form>
          {otpSent ? (
            <form
              onSubmit={handleVerifyOtp}
              className="flex flex-col gap-4 border-t border-[#EAE4D4] pt-4"
              noValidate
            >
              <TextField
                label="Mã OTP"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
              <Button
                type="submit"
                className="min-h-11 rounded-none bg-[#0E5B60] text-[13px] font-extrabold tracking-[0.06em] text-[#F9F6EC] uppercase hover:bg-[#054447]"
                disabled={otpPending}
              >
                {otpPending ? "Đang xác nhận…" : "Xác nhận mã OTP"}
              </Button>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}
