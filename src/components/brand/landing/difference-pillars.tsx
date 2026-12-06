import { BadgeCheck, HeartHandshake, QrCode, ShieldCheck, Tag } from "lucide-react";

import { StaggerCard, StaggerGroup } from "./motion-primitives";

const PILLARS = [
  {
    icon: Tag,
    tint: "bg-[#D9E7CE] text-[#1B4332]",
    title: "Giảm 50% cuối ngày",
    body: "Giá giải cứu không thấp hơn giá vốn.",
  },
  {
    icon: HeartHandshake,
    tint: "bg-[#CBE5DA] text-[#16513B]",
    title: "Quỹ Suất treo riêng",
    body: "Tách bạch hoàn toàn khỏi tiền đơn hàng.",
  },
  {
    icon: ShieldCheck,
    tint: "bg-[#DDE8D5] text-[#1B4332]",
    title: "Nhận 0đ kín đáo",
    body: "Mã giới thiệu không thu giấy tờ tùy thân.",
  },
  {
    icon: QrCode,
    tint: "bg-[#D4E6D0] text-[#1B4332]",
    title: "Bàn giao bằng QR",
    body: "Đối soát một lần, ghi sổ tác động thật.",
  },
  {
    icon: BadgeCheck,
    tint: "bg-[#CFE4CF] text-[#1B4332]",
    title: "Đối tác xét duyệt",
    body: "Admin duyệt quán và tổ chức trước khi mở.",
  },
] as const;

/**
 * Dải 5 biểu tượng tròn trên nền xanh lá nhạt (#F1F5EC) lấy cảm hứng từ GreenTomorrow,
 * nối trực tiếp dưới đường cong sóng của Hero.
 */
export function DifferencePillars() {
  return (
    <section
      aria-label="Giá trị cốt lõi FoodSave"
      className="relative bg-[#F1F5EC] pt-6 pb-16 sm:pt-8 sm:pb-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-8">
        <StaggerGroup className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
          {PILLARS.map(({ icon: Icon, tint, title, body }) => (
            <StaggerCard key={title} className="flex flex-col items-center px-2 py-3 text-center">
              <span className={`mb-4 grid size-14 place-items-center rounded-full shadow-1 ${tint}`}>
                <Icon className="size-6" aria-hidden />
              </span>
              <h2 className="font-sans text-base font-bold text-[#143023]">{title}</h2>
              <p className="mt-1.5 max-w-[22ch] text-xs leading-[1.6] text-[#4A5B53]">{body}</p>
            </StaggerCard>
          ))}
        </StaggerGroup>
      </div>
    </section>
  );
}
