"use client";

import { useActionState } from "react";

import { submitPartnerApplication } from "@/app/doi-tac/actions";
import { FieldError } from "@/components/ui/field";

import { initialFormState } from "../schemas";
import { FormMessage, SubmitButton, TextField } from "./form-bits";

export function PartnerApplyForm({ defaultKind = "store" }: { defaultKind?: "store" | "charity" }) {
  const [state, action] = useActionState(submitPartnerApplication, initialFormState);

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-3">
        <FormMessage state={state} />
        <p className="text-xs leading-relaxed text-[#4C5C57]">
          Quán ăn và tổ chức thiện nguyện không tự kích hoạt ngay — quản trị viên FoodSave sẽ xác minh thông tin
          và gửi liên kết kích hoạt tài khoản tới email bạn vừa đăng ký.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-2.5" noValidate>
      <FormMessage state={state} />

      <div className="flex flex-col gap-1">
        <label htmlFor="partner-kind" className="text-[12.5px] font-bold text-[#054447]">
          Loại hình đối tác
        </label>
        <select
          id="partner-kind"
          name="kind"
          defaultValue={state.values?.kind ?? defaultKind}
          className="h-10 w-full rounded-none border border-[#D8D2C2] bg-white px-3 text-sm font-medium text-[#13261E] transition-colors focus:border-[#0E5B60] focus:outline-none"
        >
          <option value="store">Quán ăn / Cửa hàng thực phẩm</option>
          <option value="charity">Tổ chức từ thiện / Mái ấm</option>
        </select>
      </div>

      <TextField
        label="Tên quán hoặc tổ chức"
        name="name"
        required
        placeholder="VD: Tiệm bánh Sớm Mai / Mái ấm Hướng Dương"
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />

      <div className="grid gap-2.5 sm:grid-cols-2">
        <TextField
          label="Email nhận tài khoản"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="lienhe@donvi.vn"
          defaultValue={state.values?.email}
          error={state.fieldErrors?.email}
        />
        <TextField
          label="Số điện thoại liên hệ"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          placeholder="0901234567"
          defaultValue={state.values?.phone}
          error={state.fieldErrors?.phone}
        />
      </div>

      <TextField
        label="Địa chỉ / Khu vực hoạt động"
        name="address"
        required
        placeholder="Số nhà, đường, phường/xã, quận/huyện"
        defaultValue={state.values?.address}
        error={state.fieldErrors?.address}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor="partner-note" className="text-[12.5px] font-bold text-[#054447]">
          Ghi chú ngắn <span className="font-normal text-[#5E6E68]">(không bắt buộc)</span>
        </label>
        <textarea
          id="partner-note"
          name="note"
          rows={2}
          maxLength={500}
          defaultValue={state.values?.note}
          placeholder="Khung giờ hoạt động, nhóm món hoặc quy mô hỗ trợ..."
          className="w-full rounded-none border border-[#D8D2C2] bg-white px-3 py-2 text-sm text-[#13261E] transition-colors focus:border-[#0E5B60] focus:outline-none"
        />
        {state.fieldErrors?.note ? <FieldError>{state.fieldErrors.note}</FieldError> : null}
      </div>

      <p className="text-[12px] leading-snug text-[#4C5C57]">
        Hồ sơ đối tác được Admin duyệt thủ công để đảm bảo an toàn thực phẩm & minh bạch trước khi cấp quyền.
      </p>

      <SubmitButton pendingText="Đang gửi hồ sơ…">Gửi hồ sơ để Admin duyệt</SubmitButton>
    </form>
  );
}
