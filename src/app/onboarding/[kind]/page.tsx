import { notFound, redirect } from "next/navigation";

import { isOrgKind } from "@/features/onboarding/options";
import { resumeStep, snapshotOf } from "@/features/onboarding/progress";
import { loadWizard } from "@/features/onboarding/queries";

/** /onboarding/store | /onboarding/charity ⇒ chỉ mở tiếp hồ sơ đã được cấp; đơn vị mới đi qua /doi-tac để Admin duyệt. */
export default async function OnboardingKindPage(props: PageProps<"/onboarding/[kind]">) {
  const { kind } = await props.params;
  if (!isOrgKind(kind)) notFound();
  const data = await loadWizard(kind);
  if (!data.org) redirect(`/doi-tac?kind=${encodeURIComponent(kind)}`);
  redirect(`/onboarding/${kind}/${resumeStep(kind, snapshotOf(data))}`);
}
