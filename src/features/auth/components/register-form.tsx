"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { createClient } from "@/lib/supabase/client";

import { signUp } from "../actions";
import { initialFormState, safeNextPath, type FormState } from "../schemas";
import { FormMessage, SubmitButton, TextField } from "./form-bits";
import { PartnerApplyForm } from "./partner-apply-form";

const PHONE_OTP_ENABLED = process.env.NEXT_PUBLIC_ENABLE_PHONE_OTP === "true";

function normalizeVnPhone(raw: string): string {
  const digits = raw.replace(/\s+/g, "").trim();
  if (digits.startsWith("0")) return `+84${digits.slice(1)}`;
  return digits;
}

export function RegisterForm({
  next,
  initialBranch = "personal",
  initialPartnerKind = "store",
  allowPartnerOnly = false,
}: {
  next?: string;
  initialBranch?: "personal" | "partner";
  initialPartnerKind?: "store" | "charity";
  /** Khi mở từ liên kết mời thành viên (/invite/...) chỉ hiện form tạo tài khoản cá nhân. */
  allowPartnerOnly?: boolean;
}) {
  const router = useRouter();
  const [branch, setBranch] = useState<"personal" | "partner">(allowPartnerOnly ? "personal" : initialBranch);
  const [state, action] = useActionState(signUp, initialFormState);
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [phoneName, setPhoneName] = useState("");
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
      const { error } = await createClient().auth.signInWithOtp({
        phone: formatted,
        options: phoneName.trim() ? { data: { full_name: phoneName.trim().slice(0, 120) } } : undefined,
      });
      if (error) {
        setOtpState({
          status: "error",
          message: "Không gửi được mã OTP. Kiểm tra lại số điện thoại hoặc thử đăng ký bằng email.",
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
        router.push(safeNextPath(next, "/suat-cuoi-ngay"));
        router.refresh();
      }
    } finally {
      setOtpPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Chọn nhánh: Cá nhân (Mua / Nhận hỗ trợ 0đ) hoặc Đối tác (Quán / Tổ chức) */}
      {!allowPartnerOnly ? (
        <div
          role="tablist"
          aria-label="Loại tài khoản đăng ký"
          className="grid grid-cols-2 border border-[#E2DCC9] bg-[#F9F6EC] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={branch === "personal"}
            onClick={() => setBranch("personal")}
            className={`min-h-10 cursor-pointer px-3 text-[12.5px] font-extrabold tracking-[0.03em] uppercase transition-colors ${
              branch === "personal"
                ? "border-b-2 border-[#FFBC38] bg-[#0E5B60] text-[#F9F6EC]"
                : "text-[#054447] hover:bg-[#EAE4D4]/70"
            }`}
          >
            Cá nhân
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={branch === "partner"}
            onClick={() => setBranch("partner")}
            className={`min-h-10 cursor-pointer px-2.5 text-[12.5px] font-extrabold tracking-[0.03em] whitespace-nowrap uppercase transition-colors sm:px-3 ${
              branch === "partner"
                ? "border-b-2 border-[#FFBC38] bg-[#0E5B60] text-[#F9F6EC]"
                : "text-[#054447] hover:bg-[#EAE4D4]/70"
            }`}
          >
            Đối tác<span className="hidden sm:inline"> (Quán / Tổ chức)</span>
          </button>
        </div>
      ) : null}

      {branch === "partner" ? (
        <PartnerApplyForm defaultKind={initialPartnerKind} />
      ) : state.status === "success" ? (
        <div className="flex flex-col gap-4">
          <FormMessage state={state} />
          <p className="text-sm text-ink-muted">
            Chưa nhận được thư sau 5 phút? Kiểm tra lại địa chỉ email rồi{" "}
            <Link
              href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              đăng ký lại
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          {PHONE_OTP_ENABLED ? (
            <div
              role="tablist"
              aria-label="Phương thức đăng ký cá nhân"
              className="grid grid-cols-2 border border-[#E2DCC9] bg-[#FAF8F2] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={method === "email"}
                onClick={() => setMethod("email")}
                className={`min-h-8 cursor-pointer px-2 text-[11.5px] font-bold tracking-[0.03em] uppercase transition-colors ${
                  method === "email" ? "bg-[#054447] text-[#F9F6EC]" : "text-[#054447] hover:bg-[#EAE4D4]/70"
                }`}
              >
                Email & mật khẩu
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={method === "phone"}
                onClick={() => setMethod("phone")}
                className={`min-h-8 cursor-pointer px-2 text-[11.5px] font-bold tracking-[0.03em] uppercase transition-colors ${
                  method === "phone" ? "bg-[#054447] text-[#F9F6EC]" : "text-[#054447] hover:bg-[#EAE4D4]/70"
                }`}
              >
                Số điện thoại (OTP)
              </button>
            </div>
          ) : null}

          {!PHONE_OTP_ENABLED || method === "email" ? (
            <form action={action} className="flex flex-col gap-2.5" noValidate>
              <FormMessage state={state} />
              {next ? <input type="hidden" name="next" value={next} /> : null}
              <TextField
                label="Họ và tên"
                name="fullName"
                autoComplete="name"
                required
                defaultValue={state.values?.fullName}
                error={state.fieldErrors?.fullName}
              />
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
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label="Mật khẩu"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  hint="≥ 8 ký tự, gồm chữ và số."
                  error={state.fieldErrors?.password}
                />
                <TextField
                  label="Nhập lại mật khẩu"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  required
                  error={state.fieldErrors?.confirmPassword}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="flex items-start gap-2.5 text-[12.5px] leading-snug text-ink-muted">
                  <Checkbox
                    name="acceptTerms"
                    className="mt-0.5"
                    aria-invalid={state.fieldErrors?.acceptTerms ? true : undefined}
                    aria-describedby={state.fieldErrors?.acceptTerms ? "acceptTerms-error" : undefined}
                  />
                  <span>
                    Tôi đồng ý với{" "}
                    <Link
                      href="/terms"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Điều khoản sử dụng
                    </Link>{" "}
                    và{" "}
                    <Link
                      href="/privacy"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Chính sách bảo mật
                    </Link>
                    .
                  </span>
                </label>
                {state.fieldErrors?.acceptTerms ? (
                  <FieldError id="acceptTerms-error">{state.fieldErrors.acceptTerms}</FieldError>
                ) : null}
              </div>
              <SubmitButton pendingText="Đang tạo tài khoản…">Tạo tài khoản</SubmitButton>
            </form>
          ) : (
            <div className="flex flex-col gap-3.5">
              <FormMessage state={otpState} />
              <form onSubmit={handleSendOtp} className="flex flex-col gap-3" noValidate>
                <TextField
                  label="Họ và tên"
                  name="phoneFullName"
                  autoComplete="name"
                  placeholder="Nguyễn Văn A"
                  value={phoneName}
                  onChange={(e) => setPhoneName(e.target.value)}
                />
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
                  className="flex flex-col gap-3 border-t border-[#EAE4D4] pt-3"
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
                    {otpPending ? "Đang xác nhận…" : "Xác nhận & tạo tài khoản"}
                  </Button>
                </form>
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  );
}
