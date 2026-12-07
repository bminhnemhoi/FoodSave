"use server";

import { redirect } from "next/navigation";

import { registerWithEmail, sendPasswordReset } from "@/server/auth/emails";
import { getDefaultHomeForCurrentUser } from "@/server/auth/header-viewer";
import { createClient } from "@/server/db/supabase";

import { authErrorMessage } from "./errors";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
  toFieldErrors,
  type FormState,
} from "./schemas";

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData);
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: toFieldErrors(parsed.error),
      values: { email: String(raw.email ?? "") },
    };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return { status: "error", message: authErrorMessage(error.code), values: { email: parsed.data.email } };
  }
  const explicitNext = parsed.data.next?.trim();
  redirect(explicitNext ? safeNextPath(explicitNext) : await getDefaultHomeForCurrentUser());
}

export async function signUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData);
  const parsed = signUpSchema.safeParse(raw);
  const values = { fullName: String(raw.fullName ?? ""), email: String(raw.email ?? "") };
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error), values };

  // ADR-012: FoodSave tự gửi thư xác nhận. KHÔNG gửi vai trò — vai trò chỉ được gán phía server (B1).
  const result = await registerWithEmail({
    email: parsed.data.email,
    password: parsed.data.password,
    fullName: parsed.data.fullName,
    // Quay lại đúng trang sau khi xác nhận email (vd. /invite/<token>); chỉ đường dẫn nội bộ
    next: safeNextPath(parsed.data.next),
  });
  if (!result.ok) {
    return {
      status: "error",
      message:
        result.reason === "rate_limited"
          ? authErrorMessage("over_email_send_rate_limit")
          : "Chưa gửi được thư xác nhận. Vui lòng thử lại sau ít phút.",
      values,
    };
  }
  // Cùng một thông báo dù email đã tồn tại hay chưa (không dò được tài khoản).
  return {
    status: "success",
    message: `Đã gửi thư xác nhận tới ${parsed.data.email}. Mở hộp thư (kể cả mục Quảng cáo/Spam) và bấm vào liên kết để kích hoạt tài khoản.`,
  };
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  const result = await sendPasswordReset(parsed.data.email);
  if (!result.ok) {
    return {
      status: "error",
      message:
        result.reason === "rate_limited"
          ? authErrorMessage("over_email_send_rate_limit")
          : "Chưa gửi được thư đặt lại mật khẩu. Vui lòng thử lại sau ít phút.",
    };
  }
  return {
    status: "success",
    message: "Nếu email này đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu trong vài phút.",
  };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", message: authErrorMessage(error.code) };
  redirect("/onboarding?password=updated");
}

/** Đăng xuất. Form có trường `next` (vd. trang nhận lời mời) ⇒ /login?next=… để đăng nhập lại đúng tài khoản. */
export async function signOut(formData?: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const next = formData instanceof FormData ? formData.get("next") : null;
  redirect(
    typeof next === "string" && next ? `/login?next=${encodeURIComponent(safeNextPath(next))}` : "/login",
  );
}
