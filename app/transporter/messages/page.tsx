import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { PageHeader } from "@/components/ui";
import { MessagesView } from "@/components/messages-view";
import { Flash } from "@/components/flash";

export default async function TransporterMessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("transporter");
  const locale = await getLocale();
  const bn = locale === "bn";
  return (
    <div>
      <PageHeader
        title={bn ? "বার্তা" : "Messages"}
        subtitle={bn ? "যেসব অর্ডারে আপনি বিড করেছেন বা পেয়েছেন।" : "Orders you have bid on or won."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <MessagesView userId={user.id} role="transporter" />
    </div>
  );
}
