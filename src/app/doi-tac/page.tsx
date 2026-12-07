import Image from "next/image";
import type { ReactElement } from "react";
import { z } from "zod";
import { SavedMealFrame } from "@/components/brand/saved-meal-frame";
import styles from "@/components/brand/saved-meal-pages.module.css";
import { createClient } from "@/server/db/supabase";
import { applyPartner, reviewPartner, invitePartner, claimPartner } from "./actions";
export default async function PartnerPage(props: PageProps<"/doi-tac">): Promise<ReactElement> {
  const db = await createClient(),
    {
      data: { user },
    } = await db.auth.getUser();
  const { data } = await db.rpc("meal_dashboard");
  const admin = data && typeof data === "object" && "admin" in data && data.admin === true;
  const apps = user ? await db.rpc("meal_applications") : null;
  const list = z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        kind: z.string(),
        email: z.string(),
        status: z.string(),
        reason: z.string().nullable(),
      }),
    )
    .parse(apps?.data || []);
  const { message, kind } = await props.searchParams;
  const defaultKind = kind === "charity" ? "charity" : "store";
  const charity = defaultKind === "charity";
  return (
    <SavedMealFrame section="partner">
      <main id="noi-dung" tabIndex={-1} className={styles.container}>
        <div className={styles.split}>
          <header className={styles.partnerIntro}>
            <h1 className={styles.title}>Đối tác FoodSave</h1>
            <p className={styles.lead}>
              {charity
                ? "Giới thiệu người cần bữa ăn và cấp mã để họ nhận suất treo tại quán."
                : kind === "store"
                  ? "Đăng món còn trong ngày và chọn khung giờ khách đến lấy."
                  : "Quán đăng món còn trong ngày. Tổ chức từ thiện giới thiệu người cần suất treo."}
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
          <form className={`${styles.panel} ${styles.form}`} action={applyPartner}>
            {typeof message === "string" && (
              <p className={styles.status} role="status">
                {message}
              </p>
            )}
            <h2>Đăng ký làm đối tác</h2>
            <label>
              Loại đối tác
              <select name="kind" defaultValue={defaultKind}>
                <option value="store">Quán</option>
                <option value="charity">Tổ chức từ thiện</option>
              </select>
            </label>
            <label>
              Tên đơn vị
              <input required name="name" minLength={2} maxLength={160} />
            </label>
            <label>
              Email nhận tài khoản
              <input required type="email" name="email" />
            </label>
            <button>Gửi hồ sơ để Admin duyệt</button>
          </form>
        </div>
        {list.map((a) => (
          <section className={`${styles.panel} ${styles.application}`} key={a.id}>
            <h2>{a.name}</h2>
            <p>
              {a.email} ·{" "}
              {
                { pending: "Chờ duyệt", approved: "Đã duyệt", rejected: "Từ chối", claimed: "Đã cấp quyền" }[
                  a.status
                ]
              }{" "}
              {a.reason}
            </p>
            {admin && a.status === "pending" && (
              <form className={styles.form} action={reviewPartner}>
                <input type="hidden" name="id" value={a.id} />
                <label>
                  Lý do khi từ chối
                  <input name="reason" />
                </label>
                <button name="decision" value="approved">
                  Duyệt đối tác
                </button>
                <button className={styles.secondaryButton} name="decision" value="rejected">
                  Từ chối
                </button>
              </form>
            )}
            {admin && a.status === "approved" && (
              <form className={styles.form} action={invitePartner}>
                <input type="hidden" name="id" value={a.id} />
                <button>Gửi email cấp tài khoản</button>
              </form>
            )}
            {a.status === "approved" && user?.email?.toLowerCase() === a.email.toLowerCase() && (
              <form className={styles.form} action={claimPartner}>
                <input type="hidden" name="id" value={a.id} />
                <button>Kích hoạt quyền đối tác</button>
              </form>
            )}
          </section>
        ))}
      </main>
    </SavedMealFrame>
  );
}
