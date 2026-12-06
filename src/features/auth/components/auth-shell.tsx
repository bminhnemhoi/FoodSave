import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { gfnFont } from "@/components/brand/fonts";
import { Logo } from "@/components/brand/logo";
import { photo, type PhotoId } from "@/components/brand/photos";
import { MARKET_PATH } from "@/features/market/links";
import { cn } from "@/lib/utils";

/** Bối cảnh ảnh + câu dẫn đồng bộ phong cách biên tập trang chủ FoodSave cho các trang xác thực. */
export type AuthScene = "login" | "register" | "recover";

const SCENES: Record<
  AuthScene,
  { eyebrow: string; photo: PhotoId; headline: string; body: string; position: string }
> = {
  login: {
    eyebrow: "Cùng FoodSave sẻ chia",
    photo: "trao-hop-thuc-pham",
    headline: "Mỗi suất ăn được cứu là một bữa cơm trọn vẹn được trao đi.",
    body: "Một tài khoản duy nhất kết nối người mua tiết kiệm cuối ngày, người nhận suất treo 0đ, quán ăn và tổ chức thiện nguyện.",
    position: "object-[50%_40%]",
  },
  register: {
    eyebrow: "Tham gia cộng đồng",
    photo: "banh-mi-ngot-tiem-banh",
    headline: "Thực phẩm còn ngon xứng đáng tới đúng tay người cần.",
    body: "Tạo tài khoản cá nhân để đặt suất cuối ngày giảm 50% hoặc kích hoạt mã nhận suất treo 0đ từ tổ chức thiện nguyện.",
    position: "object-[50%_45%]",
  },
  recover: {
    eyebrow: "Bảo vệ tài khoản",
    photo: "rau-cu-cho-gia-lai",
    headline: "An toàn, riêng tư và minh bạch trong từng bước xác thực.",
    body: "Khôi phục quyền truy cập tài khoản FoodSave của bạn nhanh chóng để tiếp tục hành trình cứu thực phẩm.",
    position: "object-[50%_35%]",
  },
};

type AuthShellProps = {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Ảnh + câu dẫn bên trái. Mặc định "login". */
  scene?: AuthScene;
};

/**
 * Khung xác thực đồng bộ 100% ngôn ngữ thị giác trang chủ FoodSave
 * (header #054447/#0E5B60, nền giấy ấm #F9F6EC, khối biên tập #016D74 + điểm nhấn #FFBC38, font Montserrat).
 */
export function AuthShell({ title, description, children, footer, scene = "login" }: AuthShellProps) {
  const s = SCENES[scene];
  const p = photo(s.photo);

  return (
    <div
      className={cn(
        gfnFont.variable,
        "flex min-h-dvh flex-col bg-[#F9F6EC] font-[family-name:var(--font-gfn)] text-[#13261E] antialiased",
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
      {/* Thanh header thương hiệu đồng bộ với trang chủ & /suat-cuoi-ngay */}
      <header className="sticky top-0 z-40 w-full shadow-md">
        <div className="hidden bg-[#054447] text-[#F9F6EC] md:block">
          <div className="mx-auto flex h-7 w-full max-w-[1680px] items-center justify-end gap-5 px-6 text-[11px] font-bold tracking-[0.07em] uppercase lg:px-12">
            <Link href="/" className="whitespace-nowrap transition-colors hover:text-[#FFBC38]">
              Trang chủ
            </Link>
            <Link href={MARKET_PATH} className="whitespace-nowrap transition-colors hover:text-[#FFBC38]">
              Suất cuối ngày
            </Link>
            <Link href="/doi-tac" className="whitespace-nowrap transition-colors hover:text-[#FFBC38]">
              Đăng ký đối tác
            </Link>
          </div>
        </div>
        <div className="border-b border-white/10 bg-[#0E5B60]">
          <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between gap-2 px-3 py-2 sm:px-6 sm:py-2.5 lg:px-12">
            <Link
              href="/"
              aria-label="FoodSave – Về trang chủ"
              className="group inline-flex shrink-0 items-center gap-1.5 focus-visible:outline-white sm:gap-2.5"
            >
              <Logo
                variant="mark"
                tone="white"
                decorative
                className="size-7 transition-transform duration-200 group-hover:scale-105 sm:size-10"
              />
              <span className="text-[18px] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-[#F9F6EC] sm:text-[26px]">
                Food<span className="text-[#FFBC38]">Save</span>
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <Link
                href="/"
                className="hidden min-h-9 items-center gap-1.5 px-2.5 text-[12px] font-bold tracking-[0.04em] whitespace-nowrap text-[#F9F6EC] uppercase transition-colors hover:bg-white/10 sm:inline-flex sm:min-h-10 sm:px-3.5 sm:text-[13px]"
              >
                <ArrowLeft className="size-4" aria-hidden />
                <span>Trang chủ</span>
              </Link>
              <Link
                href={MARKET_PATH}
                className="inline-flex min-h-9 items-center justify-center bg-[#FFBC38] px-3 text-[12px] font-extrabold tracking-[0.05em] whitespace-nowrap text-[#13261E] uppercase shadow-sm transition-colors hover:bg-[#ffd066] sm:min-h-10 sm:px-5 sm:text-[13px]"
              >
                Xem suất ăn
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Bố cục biên tập 2 cột trên nền giấy ấm #F9F6EC */}
      <main
        id="noi-dung"
        className="mx-auto flex w-full max-w-[1280px] flex-1 items-center px-4 py-8 sm:px-8 sm:py-12 lg:px-12"
      >
        <div className="grid w-full items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Cột trái: Khối biên tập #016D74 đồng bộ Hero trang chủ (không còn thẻ "Minh họa") */}
          <aside className="hidden flex-col justify-between bg-[#016D74] p-10 text-[#F9F6EC] shadow-lg lg:col-span-6 lg:flex">
            <div>
              <p className="text-[20px] leading-snug font-light text-[#FFBC38]">{s.eyebrow}</p>
              <h2 className="mt-2 text-[30px] leading-[1.2] font-extrabold tracking-[-0.015em] text-[#F9F6EC] uppercase xl:text-[34px]">
                {s.headline}
              </h2>
              <div className="my-6 h-[3px] w-16 bg-[#FFBC38]" aria-hidden />
              <p className="text-[16px] leading-[1.65] text-[#F9F6EC]/90">{s.body}</p>
            </div>

            <div className="mt-8">
              <div className="relative aspect-[16/10] w-full overflow-hidden border-t-4 border-[#FFBC38] bg-[#054447] shadow-xl">
                <Image
                  src={p.src}
                  alt=""
                  fill
                  preload
                  placeholder="blur"
                  sizes="(min-width: 1024px) 44vw, 100vw"
                  className={cn("object-cover", s.position)}
                />
              </div>

              <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/15 pt-5 text-[13px] text-[#F9F6EC]/85">
                <span>Quán ăn hoặc tổ chức thiện nguyện mới?</span>
                <Link
                  href="/doi-tac"
                  className="inline-flex shrink-0 items-center gap-1 font-extrabold tracking-[0.04em] text-[#FFBC38] uppercase underline-offset-4 hover:underline"
                >
                  <span>Đăng ký đối tác</span>
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            </div>
          </aside>

          {/* Cột phải: Thẻ biểu mẫu kiến trúc gọn gàng, tương phản rõ */}
          <section className="flex flex-col justify-center lg:col-span-6">
            <div className="w-full border border-t-4 border-[#E2DCC9] border-t-[#0E5B60] bg-white p-6 shadow-sm sm:p-10">
              <p className="text-[12px] font-extrabold tracking-[0.09em] text-[#0E5B60] uppercase">
                Tài khoản FoodSave
              </p>
              <h1 className="mt-2 text-[28px] leading-[1.18] font-extrabold tracking-[-0.015em] text-[#054447] uppercase sm:text-[34px]">
                {title}
              </h1>
              {description ? (
                <div className="mt-3 text-[15px] leading-[1.6] text-[#4A5A54]">{description}</div>
              ) : null}

              <div className="mt-7">{children}</div>

              {footer ? (
                <div className="mt-7 border-t border-[#EAE4D4] pt-5 text-sm text-[#4A5A54]">{footer}</div>
              ) : null}

              <div className="mt-5 border-t border-[#EAE4D4] pt-4 text-xs text-[#55645E] lg:hidden">
                Quán ăn hoặc tổ chức thiện nguyện mới?{" "}
                <Link href="/doi-tac" className="font-bold text-[#0E5B60] underline underline-offset-4">
                  Đăng ký làm đối tác
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
