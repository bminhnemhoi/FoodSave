import { ArrowLeft, BookCheck, CircleCheck, Timer } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { gfnFont } from "@/components/brand/fonts";
import { Logo } from "@/components/brand/logo";
import { IllustrativeTag } from "@/components/brand/marketing";
import { photo, type PhotoId } from "@/components/brand/photos";
import { FreshnessBadge } from "@/components/labels/freshness-badge";
import { cn } from "@/lib/utils";

/** Bối cảnh ảnh + câu dẫn của từng trang xác thực. */
export type AuthScene = "login" | "register" | "recover";

const SCENES: Record<AuthScene, { photo: PhotoId; headline: string; position: string }> = {
  login: {
    photo: "trao-hop-thuc-pham",
    headline: "Mỗi suất ăn được cứu là một bữa cơm trọn vẹn được trao đi.",
    position: "object-[50%_40%]",
  },
  register: {
    photo: "banh-mi-ngot-tiem-banh",
    headline: "Thực phẩm còn tốt đáng được tới tay người cần.",
    position: "object-[50%_45%]",
  },
  recover: {
    photo: "rau-cu-cho-gia-lai",
    headline: "Tài khoản của bạn — an toàn, riêng tư, minh bạch.",
    position: "object-[50%_35%]",
  },
};

/** Thẻ nổi minh họa — luôn gắn nhãn "Minh họa", đồng bộ bảng màu FoodSave. */
function SceneCard({ scene }: { scene: AuthScene }) {
  const base =
    "flex w-fit max-w-xs flex-col gap-1.5 border-l-4 border-[#FFBC38] bg-[#F9F6EC] p-4 text-sm leading-5 text-[#13261E] shadow-xl";
  if (scene === "register") {
    return (
      <div className={base}>
        <div className="flex items-center justify-between gap-3">
          <FreshnessBadge label="red" size="sm" />
          <IllustrativeTag />
        </div>
        <p className="font-bold text-[#054447]">Bánh mì ngọt · 24 cái</p>
        <p className="flex items-center gap-1 text-[#4A5A54] tabular-nums">
          <Timer aria-hidden className="size-4 text-[#0E5B60]" />
          Cần lấy trước 21:00
        </p>
      </div>
    );
  }
  if (scene === "recover") {
    return (
      <div className={base}>
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1 rounded bg-[#E6F2EF] px-2 py-0.5 text-xs leading-4 font-bold text-[#054447]">
            <BookCheck aria-hidden className="size-3.5 text-[#0E5B60]" />
            Sổ tác động
          </span>
          <IllustrativeTag />
        </div>
        <p className="font-bold text-[#054447]">Mọi bàn giao đều có dấu vết</p>
        <p className="text-[#4A5A54]">Ai giao, ai nhận, bao nhiêu, lúc nào.</p>
      </div>
    );
  }
  return (
    <div className={base}>
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1 text-xs leading-4 font-bold text-[#0E5B60]">
          <CircleCheck aria-hidden className="size-3.5" />
          Đã bàn giao
        </span>
        <IllustrativeTag />
      </div>
      <p className="font-bold text-[#054447]">18 ổ bánh mì cho Mái ấm Ánh Dương</p>
      <p className="text-[#4A5A54] tabular-nums">Đối soát minh bạch · 19:42</p>
    </div>
  );
}

type AuthShellProps = {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Ảnh + câu dẫn bên trái. Mặc định "login". */
  scene?: AuthScene;
};

/**
 * Khung chung đồng bộ giao diện FoodSave (#054447 / #0E5B60 / #F9F6EC / #FFBC38 + Montserrat)
 * cho các trang công khai xác thực (/login, /register, /forgot-password, /reset-password).
 */
export function AuthShell({ title, description, children, footer, scene = "login" }: AuthShellProps) {
  const s = SCENES[scene];
  const p = photo(s.photo);
  return (
    <main
      className={cn(
        gfnFont.variable,
        "grid min-h-dvh grid-rows-[auto_1fr] bg-[#F9F6EC] font-[family-name:var(--font-gfn)] text-[#13261E] antialiased lg:grid-cols-[1fr_1.15fr] lg:grid-rows-1",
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
      <aside className="relative isolate flex h-40 flex-col justify-between overflow-hidden bg-[#016D74] p-5 text-[#F9F6EC] sm:h-48 sm:px-8 lg:h-auto lg:min-h-dvh lg:p-12">
        <Image
          src={p.src}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="(min-width: 1024px) 48vw, 100vw"
          className={cn("-z-20 object-cover opacity-55", s.position)}
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-br from-[#054447]/92 via-[#016D74]/82 to-[#054447]/92"
        />

        <Link
          href="/"
          aria-label="FoodSave – Về trang chủ"
          className="inline-flex w-fit items-center gap-2.5 focus-visible:outline-white"
        >
          <Logo variant="mark" tone="white" decorative className="size-9 sm:size-11" />
          <span className="text-[24px] leading-none font-extrabold tracking-[-0.03em] text-[#F9F6EC] sm:text-[28px]">
            Food<span className="text-[#FFBC38]">Save</span>
          </span>
        </Link>

        <p className="text-sm font-semibold text-[#F9F6EC]/90 lg:hidden">
          Cứu thực phẩm cuối ngày · Quỹ Suất treo 0đ minh bạch.
        </p>

        <div className="hidden max-w-md flex-col gap-6 lg:flex">
          <SceneCard scene={scene} />
          <div className="h-[3px] w-16 bg-[#FFBC38]" aria-hidden />
          <div className="flex flex-col gap-3">
            <p className="text-[32px] leading-[1.18] font-extrabold tracking-[-0.015em] text-[#F9F6EC]">
              {s.headline}
            </p>
            <p className="text-[16px] leading-[1.6] text-[#F9F6EC]/85">
              Cửa hàng, tổ chức từ thiện và cộng đồng cùng kết nối — giải cứu thực phẩm dư thừa và trao bữa ăn
              0đ đầy tôn trọng.
            </p>
          </div>
          <p className="text-xs font-medium text-[#F9F6EC]/70">
            FoodSave Vietnam ·{" "}
            <Link
              href="/credits"
              className="underline underline-offset-4 hover:text-[#FFBC38] focus-visible:outline-white"
            >
              Nguồn ảnh
            </Link>
          </p>
        </div>
      </aside>

      <section className="flex flex-col items-center justify-between px-4 py-7 sm:px-8 sm:py-10 lg:justify-center">
        <div className="w-full max-w-[480px]">
          <div className="mb-5 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.06em] text-[#0E5B60] uppercase transition-colors hover:text-[#054447]"
            >
              <ArrowLeft className="size-4" aria-hidden />
              <span>Về trang chủ</span>
            </Link>
            <Link
              href="/suat-cuoi-ngay"
              className="text-xs font-bold tracking-[0.06em] text-[#555555] uppercase hover:text-[#0E5B60]"
            >
              Xem suất cuối ngày
            </Link>
          </div>

          <div className="border border-[#E2DCC9] bg-white p-6 shadow-sm sm:p-9">
            <div className="mb-4 h-1 w-14 bg-[#FFBC38]" aria-hidden />
            <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.015em] text-[#054447] sm:text-[32px]">
              {title}
            </h1>
            {description ? (
              <div className="mt-2.5 text-[15px] leading-[1.6] text-[#4A5A54]">{description}</div>
            ) : null}
            <div className="mt-7">{children}</div>
            {footer ? (
              <div className="mt-7 border-t border-[#EAE4D4] pt-5 text-sm text-[#4A5A54]">{footer}</div>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
