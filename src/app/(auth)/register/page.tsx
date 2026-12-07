import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";
import { safeNextPath } from "@/features/auth/schemas";
import { MARKET_PATH } from "@/features/market/links";
import { getDefaultHomeForCurrentUser } from "@/server/auth/header-viewer";
import { getUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Đăng ký" };

export default async function RegisterPage(props: PageProps<"/register">) {
  const params = await props.searchParams;
  const rawNext = typeof params.next === "string" && params.next.trim() ? params.next : undefined;
  const next = rawNext ? safeNextPath(rawNext) : undefined;
  const initialBranch = params.tab === "partner" ? "partner" : "personal";
  const initialPartnerKind = params.kind === "charity" ? "charity" : "store";

  if (initialBranch !== "partner" && (await getUser())) {
    redirect(next ?? (await getDefaultHomeForCurrentUser()));
  }
  const fromInvite = next?.startsWith("/invite/") ?? false;
  const fromMarket = next === MARKET_PATH || next?.startsWith(`${MARKET_PATH}?`);

  return (
    <AuthShell
      scene="register"
      title={initialBranch === "partner" ? "Đăng ký đối tác FoodSave" : "Tạo tài khoản FoodSave"}
      description={
        initialBranch === "partner"
          ? "Gửi hồ sơ quán ăn hoặc tổ chức từ thiện để quản trị viên xác minh và cấp tài khoản."
          : fromInvite
            ? "Dùng đúng địa chỉ email đã nhận thư mời. Sau khi xác nhận email, bạn quay lại trang nhận lời mời."
            : fromMarket
              ? "Tạo tài khoản cá nhân để mua suất cuối ngày hoặc nhận suất treo 0đ bằng mã giới thiệu."
              : "Chọn đăng ký cá nhân (mua suất giảm giá / nhận suất treo 0đ) hoặc gửi hồ sơ làm đối tác quán ăn & tổ chức."
      }
      footer={
        <>
          Đã có tài khoản?{" "}
          <Link
            href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Đăng nhập
          </Link>
        </>
      }
    >
      <RegisterForm
        next={next}
        initialBranch={initialBranch}
        initialPartnerKind={initialPartnerKind}
        allowPartnerOnly={fromInvite}
      />
    </AuthShell>
  );
}
