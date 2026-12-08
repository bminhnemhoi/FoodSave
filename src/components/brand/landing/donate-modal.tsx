"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Heart,
  Loader2,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Logo } from "@/components/brand/logo";

import { useLanding } from "./landing-context";
import { EASE_OUT } from "./motion-primitives";

const PRESET_AMOUNTS = [50_000, 100_000, 200_000, 500_000, 1_000_000, 2_000_000];
const MEAL_UNIT_COST = 20_000;

type Frequency = "once" | "monthly";
type Step = "amount" | "vietqr" | "card" | "success";

function formatShortVnd(amount: number, lang: "vi" | "en") {
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return lang === "vi" ? `${m}Tr đ` : `₫${m}M`;
  }
  const k = Math.round(amount / 1_000);
  return lang === "vi" ? `${k}K đ` : `₫${k}K`;
}

function formatFullVnd(amount: number, lang: "vi" | "en") {
  return amount.toLocaleString(lang === "vi" ? "vi-VN" : "en-US");
}

function formatMoney(amount: number, lang: "vi" | "en") {
  const formatted = formatFullVnd(Math.max(0, amount), lang);
  return lang === "vi" ? `${formatted} đ` : `₫${formatted}`;
}

function formatCardNumber(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Modal Quyên góp Quỹ Suất treo thiết kế sát giao diện modal Fundraise Up của foodbanking.org/vi:
 * - Cột trái: Ảnh biên tập sứ mệnh + Logo FoodSave + huy hiệu minh bạch + số suất ăn 0đ tương ứng
 * - Cột phải: Chọn tần suất (Một lần / Hàng tháng), 6 mức quyên góp, ô nhập số tiền tùy chỉnh,
 *   lời nhắn dành tặng, thanh toán VietQR 24/7 hoặc Thẻ/Ví và biên nhận cảm ơn.
 */
export function DonateModal() {
  const { donateOpen, donatePresetAmount, donateSessionKey } = useLanding();

  return (
    <AnimatePresence>
      {donateOpen && (
        <DonateModalDialog
          key={donateSessionKey}
          initialAmount={donatePresetAmount >= 10_000 ? donatePresetAmount : 200_000}
        />
      )}
    </AnimatePresence>
  );
}

function DonateModalDialog({ initialAmount }: { initialAmount: number }) {
  const { lang, closeDonateModal } = useLanding();
  const isVi = lang === "vi";

  const [frequency, setFrequency] = useState<Frequency>("once");
  const [amount, setAmount] = useState<number>(initialAmount);
  const [amountInput, setAmountInput] = useState<string>(() => formatFullVnd(initialAmount, lang));
  const [dedicate, setDedicate] = useState(false);
  const [donorName, setDonorName] = useState("");
  const [donorNote, setDonorNote] = useState("");

  const [step, setStep] = useState<Step>("amount");
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [serverPayref, setServerPayref] = useState<string | null>(null);

  // Card / e-wallet form state
  const [cardMethod, setCardMethod] = useState<"card" | "momo">("card");
  const [cardHolder, setCardHolder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [momoPhone, setMomoPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Tự cuộn lên đầu modal mỗi khi đổi bước (đặc biệt trên màn hình điện thoại)
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  // Body scroll lock & Escape handler
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDonateModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeDonateModal]);

  const mealsSponsored = Math.max(1, Math.floor(amount / MEAL_UNIT_COST));

  const referenceCode = useMemo(() => {
    if (serverPayref) return serverPayref;
    const suffix = String((amount % 8999) + 1000);
    return `FSQUY${suffix}`;
  }, [amount, serverPayref]);

  const vietQrUrl = useMemo(() => {
    const bank = process.env.NEXT_PUBLIC_SEPAY_BANK || "MB";
    const account = process.env.NEXT_PUBLIC_SEPAY_ACCOUNT || "0000123456789";
    const params = new URLSearchParams({
      amount: String(Math.max(10_000, amount)),
      addInfo: referenceCode,
      accountName: "QUY SUAT TREO FOODSAVE",
    });
    return `https://img.vietqr.io/image/${bank}-${account}-compact2.png?${params.toString()}`;
  }, [amount, referenceCode]);

  const handleSelectPreset = (val: number) => {
    setAmount(val);
    setAmountInput(formatFullVnd(val, lang));
    setServerPayref(null);
    setFormError(null);
  };

  const handleCustomAmountChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      setAmount(0);
      setAmountInput("");
      setServerPayref(null);
      return;
    }
    const parsed = Math.min(500_000_000, parseInt(digits, 10));
    setAmount(parsed);
    setAmountInput(formatFullVnd(parsed, lang));
    setServerPayref(null);
    setFormError(null);
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard denial
    }
  };

  const proceedToStep = async (next: "vietqr" | "card") => {
    if (amount < 10_000) {
      setFormError(isVi ? "Số tiền đóng góp tối thiểu là 10.000 đ." : "Minimum donation amount is ₫10,000.");
      return;
    }
    setFormError(null);
    if (next === "vietqr" && !serverPayref) {
      setSubmitting(true);
      try {
        const res = await fetch("/api/market/donate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount, confirm: false }),
        });
        const payload = (await res.json().catch(() => null)) as { payref?: string; error?: string } | null;
        if (res.ok && payload?.payref) {
          setServerPayref(payload.payref);
        }
      } catch {
        // Giữ trải nghiệm mượt nếu ngoại tuyến tạm thời
      } finally {
        setSubmitting(false);
      }
    }
    setStep(next);
  };

  const handleCompletePayment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (step === "card") {
      if (cardMethod === "card") {
        const cleanDigits = cardNumber.replace(/\s/g, "");
        if (cleanDigits.length < 12 || cardExpiry.length < 4 || cardCvv.length < 3 || !cardHolder.trim()) {
          setFormError(
            isVi
              ? "Vui lòng điền đầy đủ thông tin thẻ để tiếp tục."
              : "Please complete all required card details.",
          );
          return;
        }
      } else if (momoPhone.replace(/\D/g, "").length < 9) {
        setFormError(
          isVi ? "Vui lòng nhập số điện thoại Ví MoMo hợp lệ." : "Please enter a valid MoMo phone number.",
        );
        return;
      }
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/market/donate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          ...(serverPayref ? { payref: serverPayref } : {}),
          confirm: true,
        }),
      });
      const payload = (await res.json().catch(() => null)) as { payref?: string; error?: string } | null;
      if (!res.ok) {
        setFormError(
          payload?.error ??
            (isVi ? "Chưa ghi nhận được khoản góp quỹ. Vui lòng thử lại." : "Unable to record donation."),
        );
        return;
      }
      if (payload?.payref) setServerPayref(payload.payref);
      window.dispatchEvent(new Event("foodsave:fund-updated"));
      setStep("success");
    } catch {
      setFormError(
        isVi
          ? "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại."
          : "Network error. Please retry.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const bankName = process.env.NEXT_PUBLIC_SEPAY_BANK || "MB Bank";
  const bankAccount = process.env.NEXT_PUBLIC_SEPAY_ACCOUNT || "0000123456789";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? "Đóng góp Quỹ Suất treo FoodSave" : "Donate to FoodSave Suspended Meal Fund"}
      data-smooth-scroll-ignore
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      onClick={closeDonateModal}
      className="fixed inset-0 z-50 overflow-hidden bg-[#071F21]/80 backdrop-blur-[3px]"
    >
      {/* Nút đóng ghim cố định ngoài vùng cuộn để không bao giờ trôi mất khi cuộn trên điện thoại */}
      <button
        type="button"
        onClick={closeDonateModal}
        aria-label={isVi ? "Đóng cửa sổ quyên góp" : "Close donation modal"}
        className="absolute top-2.5 right-2.5 z-[60] inline-flex size-10 cursor-pointer items-center justify-center rounded-none border border-[#E2DCC9] bg-[#F9F6EC] text-[#054447] shadow-lg transition-colors hover:bg-[#FFBC38] sm:top-5 sm:right-5"
      >
        <X className="size-5" />
      </button>

      <div
        ref={scrollContainerRef}
        className="h-full w-full overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div className="flex min-h-full flex-col items-center px-2.5 pt-14 pb-8 sm:px-6 sm:py-10">
          <div className="my-auto flex w-full max-w-[940px] flex-col items-center">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="w-full shrink-0 overflow-hidden rounded-none border border-t-4 border-[#E2DCC9] border-t-[#FFBC38] bg-white text-[#13261E] shadow-[0_32px_90px_rgba(5,36,39,0.5)]"
            >
              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Cột trái trên desktop / bên dưới trên mobile: Ảnh sứ mệnh + Logo + Thông điệp tác động */}
                <div className="order-2 flex min-w-0 flex-col justify-between bg-white p-4 sm:p-6 md:order-1 md:col-span-6 md:p-7">
                  <div>
                    <div className="overflow-hidden border-t-4 border-[#FFBC38] bg-[#016D74]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/chia-suat-an.jpg"
                        alt={
                          isVi
                            ? "Trao suất ăn 0đ từ Quỹ Suất treo FoodSave"
                            : "Delivering zero-cost meals via FoodSave"
                        }
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DA] pb-4">
                      <Logo tone="color" className="h-9 w-auto" />
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 border border-[#C8DED9] bg-[#E6F2EF] px-2.5 py-1 text-[11px] font-extrabold tracking-[0.05em] text-[#054447] uppercase">
                          <ShieldCheck className="size-3.5 text-[#0E5B60]" aria-hidden />
                          {isVi ? "Minh bạch 100%" : "100% Transparent"}
                        </span>
                      </div>
                    </div>

                    <h2 className="mt-5 text-[24px] leading-[1.22] font-extrabold tracking-[-0.02em] text-[#054447]">
                      {isVi ? "Tăng tốc tác động sẻ chia" : "Accelerate Our Impact"}
                    </h2>

                    <p className="mt-3 text-[15px] leading-[1.6] text-[#3A4A44]">
                      {isVi
                        ? "Các quán ăn và tổ chức thiện nguyện luôn sẵn sàng trao đi thực phẩm còn tốt — nhưng họ cần sự tiếp sức của bạn. Với mỗi 20.000 đ đóng góp, Quỹ Suất treo tài trợ trực tiếp 1 suất ăn 0đ trao đi đầy tôn trọng."
                        : "Local food partners and charities are ready to rescue good food every evening — and they need your support. For every ₫20,000 contributed, our Suspended Meal Fund directly sponsors 1 dignified zero-cost meal."}
                    </p>
                  </div>

                  <div className="mt-6 border border-l-4 border-[#DCEAE6] border-l-[#0E5B60] bg-[#F4FAF8] p-4">
                    <p className="text-xs font-extrabold tracking-[0.08em] text-[#0E5B60] uppercase">
                      {isVi ? "Tác động ước tính từ khoản đóng góp của bạn" : "Estimated impact of your gift"}
                    </p>
                    <p className="mt-1.5 text-[15px] leading-snug text-[#13261E]">
                      {isVi ? (
                        <>
                          <strong className="text-[#054447]">{formatMoney(amount, lang)}</strong>{" "}
                          {frequency === "monthly" ? "mỗi tháng " : ""}tài trợ trực tiếp khoảng{" "}
                          <strong className="text-[#D24740]">{mealsSponsored} suất ăn 0đ</strong> đến tay
                          người cần.
                        </>
                      ) : (
                        <>
                          <strong className="text-[#054447]">{formatMoney(amount, lang)}</strong>{" "}
                          {frequency === "monthly" ? "per month " : ""}directly funds approximately{" "}
                          <strong className="text-[#D24740]">{mealsSponsored} zero-cost meals</strong> for
                          neighbors in need.
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Cột phải trên desktop / lên đầu trên mobile: Khung thanh toán đồng bộ FoodSave */}
                <div className="order-1 flex min-w-0 flex-col border-b border-[#E4DEC9] bg-[#F9F6EC] p-4 sm:p-6 md:order-2 md:col-span-6 md:border-b-0 md:border-l md:p-7">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DEC9] pb-3 md:hidden">
                    <Logo tone="color" className="h-6 w-auto shrink-0 sm:h-7" />
                    <span className="border border-[#C8DED9] bg-[#E6F2EF] px-2 py-1 text-[11px] font-extrabold text-[#054447] sm:px-2.5 sm:text-xs">
                      {formatMoney(amount, lang)} ≈ {mealsSponsored} {isVi ? "suất 0đ" : "meals"}
                    </span>
                  </div>
                  {step === "amount" && (
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-[15px] font-extrabold tracking-[0.04em] text-[#054447] uppercase">
                          <span className="inline-flex size-7 items-center justify-center bg-[#0E5B60] text-[#FFBC38]">
                            <ShieldCheck className="size-4" aria-hidden />
                          </span>
                          <span>{isVi ? "Quyên góp Quỹ Suất treo" : "Secure donation"}</span>
                        </div>

                        {/* Toggle Một lần / Hàng tháng */}
                        <div className="mt-5 grid grid-cols-2 border border-[#D9D2BE] bg-white p-1">
                          <button
                            type="button"
                            onClick={() => setFrequency("once")}
                            className={`flex min-h-10 cursor-pointer items-center justify-center text-[13px] font-extrabold tracking-[0.04em] uppercase transition-colors ${
                              frequency === "once"
                                ? "border-b-2 border-[#FFBC38] bg-[#0E5B60] text-[#F9F6EC]"
                                : "text-[#054447] hover:bg-[#F3EFE2]"
                            }`}
                          >
                            {isVi ? "Một lần" : "Give once"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setFrequency("monthly")}
                            className={`flex min-h-10 cursor-pointer items-center justify-center gap-1.5 text-[13px] font-extrabold tracking-[0.04em] uppercase transition-colors ${
                              frequency === "monthly"
                                ? "border-b-2 border-[#FFBC38] bg-[#0E5B60] text-[#F9F6EC]"
                                : "text-[#054447] hover:bg-[#F3EFE2]"
                            }`}
                          >
                            <Heart
                              className={`size-3.5 ${
                                frequency === "monthly"
                                  ? "fill-[#FFBC38] text-[#FFBC38]"
                                  : "fill-[#D24740] text-[#D24740]"
                              }`}
                              aria-hidden
                            />
                            <span>{isVi ? "Hàng tháng" : "Monthly"}</span>
                          </button>
                        </div>

                        {/* 6 mức quyên góp */}
                        <div className="mt-4 grid grid-cols-3 gap-2">
                          {PRESET_AMOUNTS.map((val) => {
                            const active = amount === val;
                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() => handleSelectPreset(val)}
                                className={`min-h-11 cursor-pointer border px-2 text-[14px] font-extrabold transition-colors ${
                                  active
                                    ? "border-[#054447] bg-[#0E5B60] text-[#F9F6EC] shadow-sm"
                                    : "border-[#D4CEBC] bg-white text-[#054447] hover:border-[#0E5B60] hover:bg-[#E6F2EF]"
                                }`}
                              >
                                {formatShortVnd(val, lang)}
                              </button>
                            );
                          })}
                        </div>

                        {/* Ô nhập số tiền tùy chỉnh */}
                        <div className="mt-4 flex items-center border border-[#C9C2B0] bg-white px-3.5 py-2.5 focus-within:border-[#0E5B60] focus-within:ring-2 focus-within:ring-[#0E5B60]/20">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={amountInput}
                            onChange={(e) => handleCustomAmountChange(e.target.value)}
                            aria-label={isVi ? "Số tiền quyên góp (VND)" : "Donation amount (VND)"}
                            className="w-full bg-transparent text-[22px] font-extrabold text-[#054447] outline-none"
                          />
                          <span className="ml-2 shrink-0 text-xs font-extrabold tracking-[0.06em] text-[#5A6A64] uppercase">
                            VND
                          </span>
                        </div>

                        {/* Checkbox dành tặng */}
                        <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-[14px] text-[#3A4A44] select-none">
                          <input
                            type="checkbox"
                            checked={dedicate}
                            onChange={(e) => setDedicate(e.target.checked)}
                            className="size-4 border-[#B9C2BE] accent-[#0E5B60]"
                          />
                          <span>
                            {isVi ? "Gửi lời nhắn hoặc ghi danh khoản đóng góp" : "Dedicate this donation"}
                          </span>
                        </label>

                        {dedicate && (
                          <div className="mt-3 space-y-2.5">
                            <input
                              type="text"
                              value={donorName}
                              onChange={(e) => setDonorName(e.target.value)}
                              placeholder={
                                isVi ? "Tên hiển thị của bạn (tùy chọn)" : "Your display name (optional)"
                              }
                              className="w-full border border-[#C9C2B0] bg-white px-3 py-2 text-sm text-[#13261E] outline-none focus:border-[#0E5B60]"
                            />
                            <input
                              type="text"
                              value={donorNote}
                              onChange={(e) => setDonorNote(e.target.value)}
                              placeholder={
                                isVi ? "Lời nhắn gửi đến cộng đồng..." : "Message to the community..."
                              }
                              className="w-full border border-[#C9C2B0] bg-white px-3 py-2 text-sm text-[#13261E] outline-none focus:border-[#0E5B60]"
                            />
                          </div>
                        )}

                        {formError && (
                          <p className="mt-3 text-xs font-semibold text-[#D24740]">{formError}</p>
                        )}
                      </div>

                      {/* Nút thanh toán đồng bộ FoodSave */}
                      <div className="mt-6 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => proceedToStep("vietqr")}
                          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#0E5B60] px-3 py-2.5 text-center text-[12.5px] leading-tight font-extrabold tracking-[0.04em] text-[#F9F6EC] uppercase transition-colors hover:bg-[#054447] sm:px-4 sm:text-[13.5px] sm:tracking-[0.06em]"
                        >
                          <QrCode className="size-4 shrink-0 text-[#FFBC38] sm:size-5" aria-hidden />
                          <span>
                            {isVi ? "Chuyển khoản nhanh VietQR 24/7" : "Instant VietQR Bank Transfer"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => proceedToStep("card")}
                          className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#FFBC38] px-3 py-2.5 text-center text-[12.5px] leading-tight font-extrabold tracking-[0.04em] text-[#13261E] uppercase transition-colors hover:bg-[#ffd066] sm:px-4 sm:text-[13.5px] sm:tracking-[0.06em]"
                        >
                          <CreditCard className="size-4 shrink-0 sm:size-5" aria-hidden />
                          <span>
                            {frequency === "monthly"
                              ? isVi
                                ? "Đóng góp hàng tháng qua Thẻ / Ví"
                                : "Donate monthly by Card / Wallet"
                              : isVi
                                ? "Đóng góp qua Thẻ / Ví MoMo"
                                : "Donate by Card / MoMo"}
                          </span>
                        </button>

                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2 text-[11px] font-extrabold tracking-[0.04em] text-[#6B7872] sm:gap-2">
                          <span className="border border-[#D9D2BE] bg-white px-2 py-0.5 text-[#0E5B60]">
                            VietQR
                          </span>
                          <span className="border border-[#D9D2BE] bg-white px-2 py-0.5 text-[#1A1F71]">
                            VISA
                          </span>
                          <span className="border border-[#D9D2BE] bg-white px-2 py-0.5 text-[#EB001B]">
                            Mastercard
                          </span>
                          <span className="border border-[#D9D2BE] bg-white px-2 py-0.5 text-[#A50064]">
                            MoMo
                          </span>
                          <span className="border border-[#D9D2BE] bg-white px-2 py-0.5 text-[#0066B3]">
                            napas
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {step === "vietqr" && (
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() => setStep("amount")}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold tracking-[0.05em] text-[#0E5B60] uppercase hover:underline"
                        >
                          <ArrowLeft className="size-4" />
                          {isVi ? "Đổi mức đóng góp" : "Change amount"}
                        </button>

                        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-[17px] font-extrabold text-[#054447] sm:text-[18px]">
                            {isVi ? "Quét mã VietQR" : "Scan VietQR Code"}
                          </h3>
                          <span className="text-[17px] font-extrabold text-[#0E5B60] sm:text-[18px]">
                            {formatMoney(amount, lang)}
                          </span>
                        </div>

                        <div className="mt-4 flex justify-center border border-[#D9D2BE] bg-white p-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={vietQrUrl}
                            alt="VietQR FoodSave"
                            className="h-44 w-44 max-w-full object-contain sm:h-52 sm:w-52"
                          />
                        </div>

                        <div className="mt-4 space-y-2.5 border border-[#D9D2BE] bg-white p-3.5 text-[13px] sm:text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="shrink-0 text-[#5A6A64]">{isVi ? "Ngân hàng" : "Bank"}</span>
                            <span className="text-right font-bold text-[#13261E]">{bankName}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="shrink-0 text-[#5A6A64]">
                              {isVi ? "Số tài khoản" : "Account No."}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy("acct", bankAccount)}
                              className="inline-flex min-w-0 cursor-pointer items-center gap-1.5 font-mono font-bold text-[#13261E] hover:text-[#0E5B60]"
                            >
                              <span className="break-all">{bankAccount}</span>
                              {copiedKey === "acct" ? (
                                <Check className="size-3.5 shrink-0 text-[#0E5B60]" />
                              ) : (
                                <Copy className="size-3.5 shrink-0 text-[#6B7872]" />
                              )}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <span className="shrink-0 text-[#5A6A64]">
                              {isVi ? "Chủ tài khoản" : "Account Name"}
                            </span>
                            <span className="text-right font-bold text-[#13261E]">
                              QUY SUAT TREO FOODSAVE
                            </span>
                          </div>
                          <div className="flex flex-col gap-1 border-t border-[#ECE8DC] pt-2">
                            <span className="text-xs font-semibold text-[#5A6A64]">
                              {isVi
                                ? "Nội dung chuyển khoản (bấm để sao chép)"
                                : "Transfer reference (tap to copy)"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy("ref", referenceCode)}
                              className="flex w-full cursor-pointer items-center justify-between gap-2 border border-[#DCEAE6] bg-[#F4FAF8] px-2.5 py-2 text-left font-mono text-[12px] font-bold text-[#0E5B60] transition-colors hover:bg-[#E6F2EF] sm:text-[13px]"
                            >
                              <span className="min-w-0 break-all">{referenceCode}</span>
                              {copiedKey === "ref" ? (
                                <Check className="size-4 shrink-0 text-[#0E5B60]" />
                              ) : (
                                <Copy className="size-4 shrink-0 text-[#0E5B60]" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleCompletePayment()}
                        className="mt-5 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#0E5B60] px-3 py-2.5 text-center text-[12.5px] leading-tight font-extrabold tracking-[0.04em] text-[#F9F6EC] uppercase transition-colors hover:bg-[#054447] disabled:opacity-70 sm:px-4 sm:text-[13.5px] sm:tracking-[0.06em]"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            <span>{isVi ? "Đang xác nhận giao dịch..." : "Verifying transfer..."}</span>
                          </>
                        ) : (
                          <span>
                            {isVi ? "Tôi đã hoàn tất chuyển khoản" : "I have completed the transfer"}
                          </span>
                        )}
                      </button>
                    </div>
                  )}

                  {step === "card" && (
                    <form onSubmit={handleCompletePayment} className="flex flex-1 flex-col justify-between">
                      <div>
                        <button
                          type="button"
                          onClick={() => setStep("amount")}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-extrabold tracking-[0.05em] text-[#0E5B60] uppercase hover:underline"
                        >
                          <ArrowLeft className="size-4" />
                          {isVi ? "Quay lại chọn mức tiền" : "Back to amount"}
                        </button>

                        <div className="mt-3 flex items-baseline justify-between">
                          <h3 className="text-[18px] font-extrabold text-[#054447]">
                            {isVi ? "Thông tin thanh toán" : "Payment details"}
                          </h3>
                          <span className="text-[18px] font-extrabold text-[#0E5B60]">
                            {formatMoney(amount, lang)}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 border border-[#D9D2BE] bg-white p-1">
                          <button
                            type="button"
                            onClick={() => {
                              setCardMethod("card");
                              setFormError(null);
                            }}
                            className={`flex min-h-10 cursor-pointer items-center justify-center gap-1.5 text-xs font-extrabold tracking-[0.04em] uppercase ${
                              cardMethod === "card"
                                ? "border-b-2 border-[#FFBC38] bg-[#0E5B60] text-[#F9F6EC]"
                                : "text-[#054447] hover:bg-[#F3EFE2]"
                            }`}
                          >
                            <CreditCard className="size-4" />
                            <span>{isVi ? "Thẻ Visa / Master" : "Credit / Debit"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCardMethod("momo");
                              setFormError(null);
                            }}
                            className={`flex min-h-10 cursor-pointer items-center justify-center gap-1.5 text-xs font-extrabold tracking-[0.04em] uppercase ${
                              cardMethod === "momo"
                                ? "border-b-2 border-[#FFBC38] bg-[#A50064] text-white"
                                : "text-[#054447] hover:bg-[#F3EFE2]"
                            }`}
                          >
                            <Smartphone className="size-4" />
                            <span>{isVi ? "Ví MoMo" : "MoMo Wallet"}</span>
                          </button>
                        </div>

                        {cardMethod === "card" ? (
                          <div className="mt-4 space-y-3">
                            <div>
                              <label className="mb-1 block text-xs font-bold text-[#4A5A54]">
                                {isVi ? "Tên chủ thẻ" : "Cardholder name"}
                              </label>
                              <input
                                type="text"
                                value={cardHolder}
                                onChange={(e) => setCardHolder(e.target.value)}
                                placeholder="NGUYEN VAN A"
                                className="w-full border border-[#C9C2B0] bg-white px-3.5 py-2.5 text-sm font-semibold uppercase outline-none focus:border-[#0E5B60]"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-bold text-[#4A5A54]">
                                {isVi ? "Số thẻ" : "Card number"}
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={cardNumber}
                                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                                placeholder="4123 4567 8901 2345"
                                className="w-full border border-[#C9C2B0] bg-white px-3.5 py-2.5 font-mono text-sm font-semibold outline-none focus:border-[#0E5B60]"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="mb-1 block text-xs font-bold text-[#4A5A54]">
                                  {isVi ? "Ngày hết hạn" : "Expiration"}
                                </label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  value={cardExpiry}
                                  onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                                  placeholder="MM/YY"
                                  className="w-full border border-[#C9C2B0] bg-white px-3.5 py-2.5 font-mono text-sm font-semibold outline-none focus:border-[#0E5B60]"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-bold text-[#4A5A54]">
                                  CVV / CVC
                                </label>
                                <input
                                  type="password"
                                  inputMode="numeric"
                                  maxLength={4}
                                  value={cardCvv}
                                  onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                                  placeholder="•••"
                                  className="w-full border border-[#C9C2B0] bg-white px-3.5 py-2.5 font-mono text-sm font-semibold outline-none focus:border-[#0E5B60]"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-4 space-y-3">
                            <div>
                              <label className="mb-1 block text-xs font-bold text-[#4A5A54]">
                                {isVi ? "Số điện thoại đăng ký Ví MoMo" : "MoMo phone number"}
                              </label>
                              <input
                                type="tel"
                                value={momoPhone}
                                onChange={(e) => setMomoPhone(e.target.value)}
                                placeholder="0901 234 567"
                                className="w-full border border-[#C9C2B0] bg-white px-3.5 py-2.5 font-mono text-sm font-semibold outline-none focus:border-[#A50064]"
                              />
                            </div>
                            <p className="border-l-4 border-[#A50064] bg-[#FDF0F7] px-3.5 py-2.5 text-xs leading-relaxed text-[#7A004A]">
                              {isVi
                                ? "Yêu cầu xác nhận thanh toán sẽ được gửi trực tiếp tới ứng dụng MoMo trên điện thoại của bạn."
                                : "A payment confirmation prompt will be sent directly to your MoMo app."}
                            </p>
                          </div>
                        )}

                        {formError && (
                          <p className="mt-3 text-xs font-semibold text-[#D24740]">{formError}</p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="mt-6 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#0E5B60] px-3 py-2.5 text-center text-[12.5px] leading-tight font-extrabold tracking-[0.04em] text-[#F9F6EC] uppercase transition-colors hover:bg-[#054447] disabled:opacity-70 sm:px-4 sm:text-[13.5px] sm:tracking-[0.06em]"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            <span>{isVi ? "Đang xử lý thanh toán..." : "Processing payment..."}</span>
                          </>
                        ) : (
                          <span>
                            {isVi
                              ? `Xác nhận đóng góp ${formatMoney(amount, lang)}`
                              : `Confirm gift of ${formatMoney(amount, lang)}`}
                          </span>
                        )}
                      </button>
                    </form>
                  )}

                  {step === "success" && (
                    <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
                      <div className="inline-flex size-16 items-center justify-center bg-[#0E5B60] text-[#FFBC38]">
                        <CheckCircle2 className="size-10" />
                      </div>
                      <h3 className="mt-4 text-[22px] font-extrabold text-[#054447]">
                        {isVi ? "Cảm ơn tấm lòng sẻ chia của bạn!" : "Thank you for your generosity!"}
                      </h3>
                      <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-[#3A4A44]">
                        {isVi ? (
                          <>
                            Khoản đóng góp{" "}
                            <strong className="text-[#054447]">{formatMoney(amount, lang)}</strong>{" "}
                            {frequency === "monthly" ? "(hàng tháng) " : ""}đã được ghi nhận vào{" "}
                            <strong>Quỹ Suất treo FoodSave</strong> — tương đương{" "}
                            <strong className="text-[#D24740]">{mealsSponsored} suất ăn 0đ</strong>.
                          </>
                        ) : (
                          <>
                            Your <strong className="text-[#054447]">{formatMoney(amount, lang)}</strong>{" "}
                            {frequency === "monthly" ? "monthly " : ""}gift has been recorded in the{" "}
                            <strong>FoodSave Suspended Meal Fund</strong> — sponsoring{" "}
                            <strong className="text-[#D24740]">{mealsSponsored} zero-cost meals</strong>.
                          </>
                        )}
                      </p>

                      <div className="mt-5 w-full border border-[#D9D2BE] bg-white p-4 text-left text-xs text-[#4A5A54]">
                        <div className="flex flex-col gap-1 py-1 sm:flex-row sm:items-center sm:justify-between">
                          <span className="shrink-0">{isVi ? "Mã biên nhận" : "Receipt ID"}</span>
                          <span className="font-mono font-bold break-all text-[#13261E] sm:text-right">
                            {referenceCode}
                          </span>
                        </div>
                        {donorName.trim() && (
                          <div className="flex justify-between py-1">
                            <span>{isVi ? "Người đóng góp" : "Donor"}</span>
                            <span className="font-bold text-[#13261E]">{donorName.trim()}</span>
                          </div>
                        )}
                        {donorNote.trim() && (
                          <div className="mt-1 border-t border-[#ECEFEC] pt-2 text-[#3A4A44] italic">
                            “{donorNote.trim()}”
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={closeDonateModal}
                        className="mt-6 inline-flex min-h-11 w-full cursor-pointer items-center justify-center bg-[#0E5B60] px-5 text-[13px] font-extrabold tracking-[0.06em] text-[#F9F6EC] uppercase transition-colors hover:bg-[#054447]"
                      >
                        {isVi ? "Hoàn tất & quay lại" : "Done & return"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Dải liên kết tin cậy dưới modal giống Fundraise Up trên GFN */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-2 text-center text-xs text-[#F9F6EC]/75 sm:gap-x-5"
            >
              <span>{isVi ? "Bảo mật mã hóa SSL 256-bit" : "256-bit SSL encrypted"}</span>
              <span aria-hidden>·</span>
              <span>
                {isVi ? "Quỹ tách biệt hoàn toàn khỏi tiền đơn hàng" : "Ring-fenced from marketplace revenue"}
              </span>
              <span aria-hidden>·</span>
              <a
                href="mailto:foodsavevietnam@gmail.com"
                className="underline underline-offset-4 hover:text-white"
              >
                {isVi ? "Hỗ trợ: foodsavevietnam@gmail.com" : "Support: foodsavevietnam@gmail.com"}
              </a>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
