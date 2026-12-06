import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";
import { safeNextPath } from "@/features/auth/schemas";
import { MARKET_PATH, MARKET_PROFILE_PATH } from "@/features/market/links";
import { getUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Đăng ký" };

export default async function RegisterPage(props: PageProps<"/register">) {
  const params = await props.searchParams;
  const rawNext = typeof params.next === "string" ? params.next : undefined;
  const next = rawNext ? safeNextPath(rawNext) : undefined;
  if (await getUser()) redirect(next ?? "/onboarding");
  const fromInvite = next?.startsWith("/invite/") ?? false;
  const fromMarket = next === MARKET_PATH || next?.startsWith(`${MARKET_PATH}?`);

  return (
    <AuthShell
      scene="register"
      title="Tạo tài khoản FoodSave"
      description={
        fromInvite
          ? "Dùng đúng địa chỉ email đã nhận thư mời. Sau khi xác nhận email, bạn quay lại trang nhận lời mời."
          : fromMarket
            ? "Sau khi xác nhận email, bạn có thể chọn mua suất cuối ngày hoặc nhận suất treo 0đ bằng mã giới thiệu."
            : "Tạo tài khoản cá nhân để đặt suất ngon cuối ngày giảm 50% hoặc kích hoạt mã nhận suất treo 0đ."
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
          {fromMarket && (
            <>
              {" · "}
              <Link
                href={MARKET_PROFILE_PATH}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Dùng số điện thoại
              </Link>
            </>
          )}
        </>
      }
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}
