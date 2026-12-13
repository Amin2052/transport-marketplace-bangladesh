import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { PageHeader } from "@/components/ui";
import { MessagesView } from "@/components/messages-view";
import { Flash } from "@/components/flash";

export default async function SellerMessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  return (
    <div>
      <PageHeader
        title={bn ? "বার্তা" : "Messages"}
        subtitle={bn ? "শুধু আপনার অর্ডারের সাথে যুক্ত ট্রান্সপোর্টারদের সাথে কথাবার্তা।" : "Conversations with transporters linked to your orders."}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <MessagesView userId={user.id} role="seller" />
    </div>
  );
}
