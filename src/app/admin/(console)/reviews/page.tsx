import { ClipboardCheck, FileSearch, Mail, MapPin, Phone, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { invitePartner, reviewPartner } from "@/app/doi-tac/actions";
import { EmptyState } from "@/components/layout/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  ChangeRequestList,
  OrgList,
  Pagination,
  QueueToolbar,
  StatusTabs,
  type Tab,
} from "@/features/org-reviews/components/queue-views";
import {
  countPending,
  listOrganizations,
  listPendingChangeRequests,
  PAGE_SIZE,
} from "@/features/org-reviews/queries";
import { parseQueueFilters, QUEUE_VIEWS, queueHref, type QueueView } from "@/features/org-reviews/schemas";
import { requireAdmin } from "@/server/auth/guards";
import { createClient } from "@/server/db/supabase";

export const metadata: Metadata = { title: "Hàng đợi duyệt — Admin" };

const BASE = "/admin/reviews";
const DEFAULT_VIEW: QueueView = "submitted";

const partnerApplicationSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["store", "charity"]),
  email: z.string(),
  phone: z.string().optional().default(""),
  address: z.string().optional().default(""),
  note: z.string().optional().default(""),
  status: z.enum(["pending", "approved", "rejected", "claimed"]),
  reason: z.string().nullable().optional(),
  created: z.string().optional(),
});

type PartnerApplication = z.infer<typeof partnerApplicationSchema>;

const PARTNER_STATUS_LABEL: Record<PartnerApplication["status"], string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt (chờ kích hoạt)",
  rejected: "Từ chối",
  claimed: "Đã kích hoạt",
};

const EMPTY_COPY: Record<QueueView, { title: string; description: string }> = {
  submitted: {
    title: "Không còn hồ sơ chờ duyệt",
    description:
      "Hồ sơ cửa hàng và tổ chức gửi duyệt sẽ xuất hiện tại đây, hồ sơ chờ lâu nhất ở đầu danh sách.",
  },
  partner_apps: {
    title: "Chưa có hồ sơ đăng ký đối tác mới",
    description:
      "Các quán ăn và tổ chức từ thiện đăng ký tại /register (hoặc /doi-tac) sẽ xuất hiện tại đây để bạn duyệt và gửi liên kết kích hoạt.",
  },
  changes: {
    title: "Không có yêu cầu cập nhật nào",
    description:
      "Khi tổ chức đã duyệt muốn sửa thông tin pháp lý, yêu cầu sẽ xuất hiện tại đây để bạn so sánh cũ/mới.",
  },
  needs_changes: {
    title: "Không có hồ sơ đang chờ bổ sung",
    description: "Hồ sơ bạn yêu cầu bổ sung sẽ nằm ở đây cho tới khi bên đăng ký gửi lại.",
  },
  approved: { title: "Chưa có hồ sơ được duyệt", description: "Hồ sơ đã duyệt sẽ xuất hiện tại đây." },
  rejected: {
    title: "Chưa có hồ sơ bị từ chối",
    description: "Hồ sơ bị từ chối sẽ xuất hiện tại đây kèm lý do.",
  },
  suspended: {
    title: "Không có tổ chức bị tạm khóa",
    description: "Tổ chức bị tạm khóa sẽ xuất hiện tại đây.",
  },
};

/** Hàng đợi duyệt (P1-09, US-ADM-02): hồ sơ theo trạng thái, yêu cầu cập nhật, lọc loại, tìm tên, phân trang. */
export default async function AdminReviewsPage(props: PageProps<"/admin/reviews">) {
  await requireAdmin();
  const rawParams = await props.searchParams;
  const flashMessage = typeof rawParams.message === "string" ? rawParams.message : undefined;
  const filters = parseQueueFilters(rawParams, QUEUE_VIEWS, DEFAULT_VIEW);
  const now = new Date();

  const db = await createClient();
  const [counts, partnerAppsRes] = await Promise.all([countPending(), db.rpc("meal_applications")]);
  const allPartnerApps = z
    .array(partnerApplicationSchema)
    .catch([])
    .parse(partnerAppsRes.data ?? []);
  const pendingPartnerApps = allPartnerApps.filter((a) => a.status === "pending").length;

  let list: { total: number; outOfRange: boolean; node: React.ReactNode | null };
  if (filters.view === "partner_apps") {
    const filteredApps = allPartnerApps.filter((a) => {
      if (filters.kind && a.kind !== filters.kind) return false;
      if (filters.q) {
        const needle = filters.q.toLowerCase();
        const hay = `${a.name} ${a.email} ${a.phone} ${a.address}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const start = (filters.page - 1) * PAGE_SIZE;
    const slice = filteredApps.slice(start, start + PAGE_SIZE);
    list = {
      total: filteredApps.length,
      outOfRange: filteredApps.length > 0 && slice.length === 0,
      node: slice.length ? <PartnerApplicationList rows={slice} /> : null,
    };
  } else if (filters.view === "changes") {
    const r = await listPendingChangeRequests(filters);
    list = {
      total: r.total,
      outOfRange: r.outOfRange,
      node: r.rows.length ? <ChangeRequestList rows={r.rows} now={now} /> : null,
    };
  } else {
    const r = await listOrganizations({
      statuses: [filters.view],
      kind: filters.kind,
      q: filters.q,
      page: filters.page,
      order: filters.view === "submitted" ? "waiting" : "recent",
    });
    list = {
      total: r.total,
      outOfRange: r.outOfRange,
      node: r.rows.length ? (
        <OrgList
          rows={r.rows}
          mode={filters.view === "submitted" ? "queue" : "decided"}
          detailBase={BASE}
          now={now}
        />
      ) : null,
    };
  }

  const tabs: Tab<QueueView>[] = [
    { view: "submitted", label: "Chờ duyệt", count: counts.submitted },
    { view: "partner_apps", label: "Đăng ký đối tác", count: pendingPartnerApps },
    { view: "changes", label: "Cập nhật hồ sơ", count: counts.changes },
    { view: "needs_changes", label: "Cần bổ sung" },
    { view: "approved", label: "Đã duyệt" },
    { view: "rejected", label: "Bị từ chối" },
    { view: "suspended", label: "Tạm khóa" },
  ];

  const filtered = filters.kind !== null || filters.q !== "";
  const isQueue =
    filters.view === "submitted" || filters.view === "changes" || filters.view === "partner_apps";
  const empty = EMPTY_COPY[filters.view];

  return (
    <>
      <PageHeader
        title="Hàng đợi duyệt"
        description="Duyệt hồ sơ cửa hàng và tổ chức (gồm đăng ký đối tác mới từ /register), xem giấy tờ và ghi lý do khi chưa duyệt."
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Hàng đợi duyệt" }]}
      >
        <StatusTabs
          base={BASE}
          filters={filters}
          tabs={tabs}
          defaultView={DEFAULT_VIEW}
          label="Lọc theo trạng thái"
        />
      </PageHeader>

      {flashMessage ? (
        <p
          role="status"
          className="mb-4 rounded-lg border border-primary/25 bg-primary/5 px-4 py-3 text-sm font-medium text-ink"
        >
          {flashMessage}
        </p>
      ) : null}

      <div className="flex flex-col gap-4">
        <QueueToolbar
          base={BASE}
          filters={filters}
          defaultView={DEFAULT_VIEW}
          total={list.total}
          unit={filters.view === "changes" ? "yêu cầu" : "hồ sơ"}
          sortNote={isQueue ? "chờ lâu nhất trước" : "mới xử lý trước"}
        />

        {list.node ?? (
          <EmptyList
            outOfRange={list.outOfRange}
            filtered={filtered}
            title={empty.title}
            description={empty.description}
            resetHref={queueHref(BASE, filters, { kind: null, q: "", page: 1 }, DEFAULT_VIEW)}
            firstPageHref={queueHref(BASE, filters, { page: 1 }, DEFAULT_VIEW)}
          />
        )}

        <Pagination
          base={BASE}
          filters={filters}
          defaultView={DEFAULT_VIEW}
          total={list.total}
          pageSize={PAGE_SIZE}
        />
      </div>
    </>
  );
}

function PartnerApplicationList({ rows }: { rows: PartnerApplication[] }) {
  const returnTo = "/admin/reviews?view=partner_apps";
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((a) => (
        <li key={a.id} className="rounded-xl border bg-surface p-5 shadow-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-bg px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                  {a.kind === "store" ? "Quán ăn / Cửa hàng" : "Tổ chức từ thiện"}
                </span>
                <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold text-ink">
                  {PARTNER_STATUS_LABEL[a.status]}
                </span>
              </div>
              <h3 className="text-base font-bold text-ink">{a.name}</h3>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-4 shrink-0" aria-hidden />
              {a.email}
            </span>
            {a.phone ? (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-4 shrink-0" aria-hidden />
                {a.phone}
              </span>
            ) : null}
            {a.address ? (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 shrink-0" aria-hidden />
                {a.address}
              </span>
            ) : null}
          </div>

          {a.note ? <p className="mt-2 text-sm text-ink-muted">Ghi chú: {a.note}</p> : null}
          {a.reason ? <p className="mt-2 text-sm font-medium text-danger">Lý do: {a.reason}</p> : null}

          {a.status === "pending" ? (
            <form action={reviewPartner} className="mt-4 flex flex-wrap items-end gap-2 border-t pt-4">
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <label className="flex min-w-[220px] flex-1 flex-col gap-1 text-xs font-medium text-ink-muted">
                Lý do (bắt buộc khi từ chối)
                <input
                  name="reason"
                  placeholder="Nhập lý do nếu từ chối hồ sơ..."
                  className="h-10 rounded-md border border-border bg-bg px-3 text-sm text-ink"
                />
              </label>
              <Button type="submit" name="decision" value="approved" className="min-h-10">
                Duyệt đối tác
              </Button>
              <Button type="submit" name="decision" value="rejected" variant="outline" className="min-h-10">
                Từ chối
              </Button>
            </form>
          ) : null}

          {a.status === "approved" ? (
            <form action={invitePartner} className="mt-4 border-t pt-4">
              <input type="hidden" name="id" value={a.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <Button type="submit" variant="outline" className="min-h-10">
                Gửi email liên kết kích hoạt tài khoản
              </Button>
            </form>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function EmptyList({
  outOfRange,
  filtered,
  title,
  description,
  resetHref,
  firstPageHref,
}: {
  outOfRange: boolean;
  filtered: boolean;
  title: string;
  description: string;
  resetHref: string;
  firstPageHref: string;
}) {
  if (outOfRange) {
    return (
      <EmptyState
        icon={FileSearch}
        variant="section"
        title="Trang này không còn dữ liệu"
        description="Danh sách đã thay đổi kể từ lúc bạn mở. Quay về trang đầu để xem tiếp."
        action={
          <Button asChild variant="outline">
            <Link href={firstPageHref}>Về trang đầu</Link>
          </Button>
        }
      />
    );
  }
  if (filtered) {
    return (
      <EmptyState
        icon={SearchX}
        variant="section"
        title="Không có kết quả khớp bộ lọc"
        description="Thử bỏ bớt điều kiện lọc hoặc tìm bằng một phần tên."
        action={
          <Button asChild variant="outline">
            <Link href={resetHref}>Xóa lọc</Link>
          </Button>
        }
      />
    );
  }
  return (
    <EmptyState
      icon={ClipboardCheck}
      variant="section"
      title={title}
      description={description}
      action={
        <Button asChild variant="outline">
          <Link href="/admin/reviews?view=approved">Xem hồ sơ đã duyệt</Link>
        </Button>
      }
    />
  );
}
