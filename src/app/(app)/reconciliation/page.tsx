import type { Metadata } from "next";
import { PageHeader } from "@/components/layout";
import { ReconciliationView } from "@/features/reconciliation";
import { it } from "@/lib/i18n/it";

export const metadata: Metadata = { title: it.pages.reconciliation.title };

export default function Page() {
  return (
    <>
      <PageHeader
        title={it.pages.reconciliation.title}
        description={it.pages.reconciliation.description}
      />
      <ReconciliationView />
    </>
  );
}
