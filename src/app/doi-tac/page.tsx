import Image from "next/image";
import Link from "next/link";
import type { ReactElement } from "react";
import { z } from "zod";

import { SavedMealFrame } from "@/components/brand/saved-meal-frame";
import styles from "@/components/brand/saved-meal-pages.module.css";
import { PartnerApplyForm } from "@/features/auth/components/partner-apply-form";
import { getHeaderViewer } from "@/server/auth/header-viewer";
import { createClient } from "@/server/db/supabase";

import { claimPartner } from "./actions";

const applicationSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["store", "charity"]),
  email: z.string(),
  status: z.enum(["pending", "approved", "rejected", "claimed"]),
  reason: z.string().nullable().optional(),
});

const STATUS_LABEL: Record<z.infer<typeof applicationSchema>["status"], string> = {
  pending: "Đang chờ Admin duyệt",
  approved: "Đã duyệt — sẵn sàng kích hoạt",
  rejected: "Từ chối",
  claimed: "Đã kích hoạt quyền đối tác",
};

export default async function PartnerPage(props: PageProps<"/doi-tac">): Promise<ReactElement> {
  const [db, viewer, params] = await Promise.all([
    createClient(),
    getHeaderViewer(),
    props.searchParams,
  ]);
  const {
    data: { user },
  } = await db.auth.getUser();
  const apps = user ? await db.rpc("meal_applications") : null;
  const userEmail = user?.email?.toLowerCase() ?? "";
  // Trang công khai chỉ hiện hồ sơ của CHÍNH người đang đăng nhập; thao tác duyệt Admin nằm tại /admin/reviews.
  const myApplications = z
    .array(applicationSchema)
    .catch([])
    .parse(apps?.data || [])
    .filter((a) => userEmail && a.email.toLowerCase() === userEmail);

  const { message, kind } = params;
  const defaultKind = kind === "charity" ? "charity" : "store";
  const charity = defaultKind === "charity";

  return (
    <SavedMealFrame section="partner" viewer={viewer}>
      <main id="noi-dung" tabIndex={-1} className={styles.container}>
        <div className={styles.split}>
          <header className={styles.partnerIntro}>
            <h1 className={styles.title}>Đối tác FoodSave</h1>
            <p className={styles.lead}>
              {charity
                ? "Giới thiệu người cần bữa ăn và cấp mã để họ nhận suất treo 0đ tại quán, đồng thời kết nối nhận lô thực phẩm từ cửa hàng lân cận."
                : kind === "store"
                  ? "Đăng món dư cuối ngày giảm 50%, phân bổ suất treo 0đ và quản lý kho lô tặng trên một cổng duy nhất."
                  : "Quán ăn đăng suất dư cuối ngày & lô tặng. Tổ chức từ thiện kết nối kho tặng và cấp mã suất treo 0đ cho người cần."}
            </p>
            <div className={styles.partnerPhoto}>
              <Image
                src={
                  charity ? "/foodsave-mot-suat/doi-tac-to-chuc.webp" : "/foodsave-mot-suat/doi-tac-quan.webp"
                }
                alt=""
                fill
                sizes="(max-width: 750px) 86vw, 510px"
              />
            </div>
          </header>

          <section className={styles.panel}>
            {typeof message === "string" && (
              <p className={styles.status} role="status">
                {message}
              </p>
            )}
            <h2 style={{ marginBottom: "14px" }}>Đăng ký làm đối tác</h2>
            <PartnerApplyForm defaultKind={defaultKind} />
            <p style={{ marginTop: "14px", fontSize: "13px", color: "#4C5C57" }}>
              Bạn là người mua hoặc người nhận suất treo?{" "}
              <Link href="/register" style={{ fontWeight: 700, color: "#0E5B60" }}>
                Đăng ký tài khoản cá nhân tại đây
              </Link>
              .
            </p>
          </section>
        </div>

        {myApplications.map((a) => (
          <section className={`${styles.panel} ${styles.application}`} key={a.id}>
            <h2>
              {a.name} ({a.kind === "store" ? "Quán ăn" : "Tổ chức từ thiện"})
            </h2>
            <p>
              {a.email} · <strong>{STATUS_LABEL[a.status]}</strong>
              {a.reason ? ` — ${a.reason}` : ""}
            </p>
            {a.status === "approved" && (
              <form className={styles.form} action={claimPartner}>
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="kind" value={a.kind} />
                <button>Kích hoạt quyền đối tác & vào cổng quản lý</button>
              </form>
            )}
            {a.status === "claimed" && (
              <p style={{ marginTop: "10px" }}>
                <Link
                  href={a.kind === "store" ? "/store/meals" : "/charity/beneficiaries"}
                  style={{ fontWeight: 700, color: "#0E5B60" }}
                >
                  Mở cổng {a.kind === "store" ? "Cửa hàng" : "Tổ chức"} →
                </Link>
              </p>
            )}
          </section>
        ))}
      </main>
    </SavedMealFrame>
  );
}
