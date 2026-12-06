"use client";

import { ChevronDown, Mail } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

import { SUPPORT_EMAIL } from "@/lib/contact";

import { useLanding } from "./landing-context";
import { EASE_OUT, FloatingCutout, Reveal } from "./motion-primitives";

const FAQ_ITEMS = {
  vi: [
    {
      q: "Suất cuối ngày được tính giá như thế nào?",
      a: "Giá giải cứu bằng 50% giá gốc và không thấp hơn giá vốn của quán. Bạn đặt trước, thanh toán qua QR và đến nhận món trong khung giờ hẹn.",
    },
    {
      q: "Nhận món tại quán như thế nào?",
      a: "Sau khi thanh toán, ứng dụng cấp mã nhận món kèm thời hạn. Quán quét hoặc đối chiếu mã là giao ngay, không cần chờ đợi.",
    },
    {
      q: "Ai được nhận suất treo 0đ?",
      a: "Người có mã giới thiệu cá nhân từ tổ chức thiện nguyện đối tác (hiệu lực 3 tháng, không lưu giấy tờ tùy thân). Mỗi mã dùng tối đa 1 suất mỗi ngày.",
    },
    {
      q: "Quán hoặc tổ chức đăng ký làm đối tác ra sao?",
      a: "Gửi hồ sơ tại trang Đăng ký đối tác kèm thông tin liên hệ. Quản trị viên xác minh và cấp tài khoản trực tiếp qua email.",
    },
  ],
  en: [
    {
      q: "How are evening rescue meals priced?",
      a: "Rescue meals are priced at 50% off retail and never below the shop's base ingredient cost. Reserve ahead, pay via QR, and pick up during the pickup window.",
    },
    {
      q: "How does pickup work at the shop?",
      a: "Once confirmed, your order displays a pickup code with a valid window. Show the code to shop staff for immediate handover.",
    },
    {
      q: "Who is eligible for zero-cost suspended meals?",
      a: "Individuals holding a personal referral code issued by a partner charity (valid for 3 months, zero ID documents collected, up to 1 meal per day).",
    },
    {
      q: "How can a restaurant or charity join as a partner?",
      a: "Submit an application on our Partner Registration page. Our admin team verifies each profile and issues verified credentials via email.",
    },
  ],
} as const;

export function FaqSection() {
  const { lang } = useLanding();
  const isVi = lang === "vi";
  const items = FAQ_ITEMS[lang];
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const reduced = useReducedMotion();

  return (
    <section
      id="cau-hoi-thuong-gap"
      aria-labelledby="faq-heading"
      className="bg-[#F9F6EC] pt-24 pb-20 text-[#13261E] sm:pt-28 sm:pb-24"
    >
      <div className="mx-auto w-full max-w-[1680px] px-4 sm:px-10 lg:px-14">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal direction="left" distance={28} className="min-w-0 lg:col-span-4">
            <p className="text-[24px] leading-[1.2] font-light text-[#0E5B60] sm:text-[34px]">
              {isVi ? "Giải đáp" : "Answers"}
            </p>
            <h2
              id="faq-heading"
              className="mt-1 text-[26px] leading-[1.15] font-extrabold tracking-[0.02em] text-[#0E5B60] uppercase sm:text-[38px]"
            >
              {isVi ? "Câu hỏi thường gặp" : "Frequently Asked Questions"}
            </h2>
            <p className="mt-5 text-[16px] leading-[1.6] text-[#2D2D2D]">
              {isVi
                ? "Cần hỗ trợ thêm về suất ăn cuối ngày, Quỹ Suất treo hoặc đăng ký đối tác? Liên hệ trực tiếp đội ngũ FoodSave:"
                : "Need more details on evening rescue meals, the Suspended Meal Fund, or partner onboarding? Reach our team directly:"}
            </p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="mt-5 inline-flex items-center gap-2 text-[16px] font-bold text-[#054447] underline-offset-4 hover:text-[#016D74] hover:underline"
            >
              <Mail className="size-4.5" aria-hidden />
              {SUPPORT_EMAIL}
            </a>
            <div className="mt-8 hidden w-full max-w-full items-end lg:flex">
              <FloatingCutout
                src="/brand/cutouts/broccoli.png"
                direction="left"
                delay={0.14}
                className="w-[54%] max-w-[230px] shrink-0 rotate-[-14deg]"
              />
              <FloatingCutout
                src="/brand/cutouts/banh-mi.png"
                direction="up"
                delay={0.22}
                className="-ml-6 w-[52%] max-w-[220px] shrink-0 rotate-[14deg]"
              />
            </div>
          </Reveal>

          <Reveal direction="right" delay={0.08} distance={28} className="min-w-0 lg:col-span-8">
            <div className="divide-y divide-[#E4DEC9] border border-[#E4DEC9] bg-white shadow-sm">
              {items.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-5 text-left transition-colors hover:bg-[#F9F6EC]/60 sm:px-7 sm:py-6"
                    >
                      <span className="text-[17px] font-bold text-[#13261E] sm:text-[20px]">{item.q}</span>
                      <span
                        className={`inline-flex size-9 shrink-0 items-center justify-center transition-transform duration-300 ${
                          isOpen ? "rotate-180 bg-[#016D74] text-[#F9F6EC]" : "bg-[#016D74]/10 text-[#016D74]"
                        }`}
                      >
                        <ChevronDown className="size-5" aria-hidden />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={reduced ? false : { height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={reduced ? undefined : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: EASE_OUT }}
                          className="overflow-hidden"
                        >
                          <p className="px-5 pb-6 text-[15px] leading-[1.68] text-[#2D2D2D] sm:px-7 sm:pb-7 sm:text-[17px]">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
