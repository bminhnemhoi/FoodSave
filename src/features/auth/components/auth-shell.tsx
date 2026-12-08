import { ArrowLeft, ArrowRight } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import { gfnFont } from "@/components/brand/fonts";
import { Logo } from "@/components/brand/logo";
import { MARKET_PATH } from "@/features/market/links";
import { cn } from "@/lib/utils";

import authLoginHero from "../../../../public/images/auth-login-hero.jpg";
import banhMiNgot from "../../../../public/images/banh-mi-ngot-tiem-banh.jpg";
import rauCu from "../../../../public/images/rau-cu-cho-gia-lai.jpg";

/** Bối cảnh ảnh độ phân giải cao + thông điệp overlay cho từng trang xác thực. */
export type AuthScene = "login" | "register" | "recover";

const SCENES: Record<
  AuthScene,
  {
    src: StaticImageData;
    eyebrow: string;
    headline: string;
    body: string;
    position: string;
  }
> = {
  login: {
    src: authLoginHero,
    eyebrow: "Cứu thực phẩm · Trao yêu thương",
    headline: "Mỗi bữa ăn được cứu là một niềm vui trọn vẹn được sẻ chia.",
    body: "Một tài khoản duy nhất kết nối người mua tiết kiệm cuối ngày, người nhận suất treo 0đ, quán ăn và tổ chức thiện nguyện.",
    position: "object-[50%_38%]",
  },
  register: {
    src: banhMiNgot,
    eyebrow: "Mô hình hai vòng tròn · FoodSave",
    headline: "Thực phẩm còn ngon xứng đáng tới đúng bàn ăn người cần.",
    body: "Tạo tài khoản cá nhân để đặt suất ngon cuối ngày giảm 50% hoặc kích hoạt mã nhận suất treo 0đ minh bạch.",
    position: "object-center",
  },
  recover: {
    src: rauCu,
    eyebrow: "Bảo vệ tài khoản FoodSave",
    headline: "An toàn, riêng tư và minh bạch trong từng bước xác thực.",
    body: "Khôi phục quyền truy cập nhanh chóng để tiếp tục hành trình giảm lãng phí thực phẩm cùng cộng đồng.",
    position: "object-center",
  },
};

type AuthShellProps = {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Ảnh + thông điệp overlay nửa trái. Mặc định "login". */
  scene?: AuthScene;
};

/**
 * Khung xác thực khóa gọn 100dvh trên desktop (không cuộn trang):
 * - Nửa trái 50%: ảnh biên tập full-bleed chất lượng cao + overlay gradient & thông điệp ý nghĩa.
 * - Nửa phải 50%: nền giấy ấm #F9F6EC + thẻ form sắc nét đồng bộ trang chủ FoodSave.
 */
export function AuthShell({ title, description, children, footer, scene = "login" }: AuthShellProps) {
  const s = SCENES[scene];

  return (
    <div
      className={cn(
        gfnFont.variable,
        "flex min-h-dvh flex-col bg-[#F9F6EC] font-[family-name:var(--font-gfn)] text-[#13261E] antialiased lg:grid lg:h-dvh lg:grid-cols-2 lg:overflow-hidden",
      )}
      style={
        {
          "--primary": "#0e5b60",
          "--primary-hover": "#054447",
          "--primary-active": "#054447",
          "--primary-foreground": "#f9f6ec",
          "--ring": "#0e5b60",
        } as React.CSSProperties
      }
    >
      {/* Header gọn chỉ hiển thị trên mobile/tablet (< lg) */}
      <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#0E5B60] shadow-md lg:hidden">
        <div className="mx-auto flex w-full items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-2.5">
          <Link
            href="/"
            aria-label="FoodSave – Về trang chủ"
            className="inline-flex shrink-0 items-center gap-1.5 sm:gap-2.5"
          >
            <Logo variant="mark" tone="white" decorative className="size-7 sm:size-9" />
            <span className="text-[18px] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-[#F9F6EC] sm:text-[24px]">
              Food<span className="text-[#FFBC38]">Save</span>
            </span>
          </Link>

          <Link
            href={MARKET_PATH}
            className="inline-flex min-h-9 shrink-0 items-center justify-center bg-[#FFBC38] px-3 text-[12px] font-extrabold tracking-[0.05em] whitespace-nowrap text-[#13261E] uppercase shadow-sm transition-colors hover:bg-[#ffd066]"
          >
            Xem suất ăn
          </Link>
        </div>
      </header>

      {/* Nửa trái 50% (Desktop): Ảnh full-bleed chất lượng cao + overlay thông điệp sâu sắc */}
      <aside className="relative isolate hidden h-dvh flex-col justify-between overflow-hidden bg-[#042D30] p-10 text-[#F9F6EC] lg:flex xl:p-12">
        <Image
          src={s.src}
          alt=""
          fill
          preload
          quality={85}
          placeholder="blur"
          sizes="(min-width: 1024px) 50vw, 1px"
          className={cn("-z-20 object-cover", s.position)}
        />
        {/* Phủ gradient nhẹ ở đỉnh cho logo và sâu êm ở phần dưới để chữ overlay nổi bật mà vẫn giữ ảnh sáng đẹp */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#042D30]/70 via-transparent via-30% to-transparent"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-[#042427]/96 via-[#054447]/68 via-42% to-transparent"
        />

        {/* Logo thương hiệu góc trên trái */}
        <Link
          href="/"
          aria-label="FoodSave – Về trang chủ"
          className="group inline-flex w-fit items-center gap-2.5 focus-visible:outline-white"
        >
          <Logo
            variant="mark"
            tone="white"
            decorative
            className="size-10 drop-shadow-md transition-transform duration-200 group-hover:scale-105"
          />
          <span className="text-[26px] leading-none font-extrabold tracking-[-0.03em] text-[#F9F6EC] drop-shadow-sm">
            Food<span className="text-[#FFBC38]">Save</span>
          </span>
        </Link>

        {/* Lớp chữ overlay tinh tế ở phần dưới bên trái */}
        <div className="max-w-xl">
          <div className="flex items-center gap-3">
            <span className="h-[3px] w-11 bg-[#FFBC38]" aria-hidden />
            <p className="text-[12px] font-extrabold tracking-[0.14em] text-[#FFBC38] uppercase drop-shadow-sm">
              {s.eyebrow}
            </p>
          </div>
          <h2 className="mt-3.5 text-[28px] leading-[1.18] font-extrabold tracking-[-0.015em] text-[#F9F6EC] drop-shadow-[0_2px_14px_rgba(0,0,0,0.35)] xl:text-[36px]">
            {s.headline}
          </h2>
          <p className="mt-3.5 max-w-lg text-[15px] leading-[1.6] text-[#F9F6EC]/90 xl:text-[16px]">
            {s.body}
          </p>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/20 pt-4 text-[13px] text-[#F9F6EC]/85">
            <span>Quán ăn hoặc tổ chức thiện nguyện mới?</span>
            <Link
              href="/register?tab=partner"
              className="inline-flex shrink-0 items-center gap-1.5 font-extrabold tracking-[0.05em] text-[#FFBC38] uppercase underline-offset-4 transition-colors hover:text-[#ffd57a] hover:underline"
            >
              <span>Đăng ký đối tác</span>
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      </aside>

      {/* Nửa phải 50%: Khóa gọn trong 100dvh, căn giữa tuyệt đối không thừa cuộn */}
      <main
        id="noi-dung"
        className="flex flex-1 flex-col justify-between px-4 py-6 sm:px-8 lg:h-dvh lg:overflow-y-auto lg:px-10 lg:py-5 xl:px-14 xl:py-7"
      >
        {/* Thanh điều hướng phụ gọn góc trên bên phải */}
        <div className="mx-auto hidden w-full max-w-[460px] shrink-0 items-center justify-between lg:flex">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-extrabold tracking-[0.07em] text-[#0E5B60] uppercase transition-colors hover:text-[#054447]"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            <span>Về trang chủ</span>
          </Link>
          <Link
            href={MARKET_PATH}
            className="text-[12px] font-extrabold tracking-[0.07em] text-[#5A6A64] uppercase transition-colors hover:text-[#0E5B60]"
          >
            Suất cuối ngày
          </Link>
        </div>

        {/* Thẻ form trung tâm */}
        <div className="mx-auto my-auto w-full max-w-[460px] py-1">
          <div className="w-full border border-t-4 border-[#E2DCC9] border-t-[#0E5B60] bg-white px-5 py-4 shadow-[0_14px_40px_rgba(5,68,71,0.06)] sm:px-7 sm:py-4 xl:px-8 xl:py-6">
            <p className="text-[11px] font-extrabold tracking-[0.11em] text-[#0E5B60] uppercase">
              Tài khoản FoodSave
            </p>
            <h1 className="mt-1 text-[23px] leading-[1.16] font-extrabold tracking-[-0.015em] text-[#054447] uppercase xl:text-[27px]">
              {title}
            </h1>
            {description ? (
              <div className="mt-1.5 text-[13px] leading-[1.5] text-[#4A5A54]">{description}</div>
            ) : null}

            <div className="mt-4">{children}</div>

            {footer ? (
              <div className="mt-4 border-t border-[#EAE4D4] pt-3.5 text-[13px] text-[#4A5A54]">{footer}</div>
            ) : null}

            {scene !== "register" ? (
              <div className="mt-4 border-t border-[#EAE4D4] pt-3.5 text-xs text-[#55645E] lg:hidden">
                Quán ăn hoặc tổ chức thiện nguyện mới?{" "}
                <Link
                  href="/register?tab=partner"
                  className="font-bold text-[#0E5B60] underline underline-offset-4"
                >
                  Đăng ký làm đối tác
                </Link>
              </div>
            ) : null}
          </div>
        </div>

        {/* Dòng bản quyền mỏng giữ cân bằng khung 100dvh */}
        <p className="mx-auto hidden w-full max-w-[460px] shrink-0 text-center text-[11px] text-[#6B7A74] lg:block">
          © 2026 FoodSave Vietnam · Giải cứu thực phẩm &amp; Quỹ Suất treo 0đ minh bạch
        </p>
      </main>
    </div>
  );
}
