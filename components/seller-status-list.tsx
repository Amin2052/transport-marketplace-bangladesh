import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { PageHeader } from "@/components/ui";
import { OrderTable } from "@/components/order-table";
import { Flash } from "@/components/flash";

const VIEWS: Record<string, { statuses: string[]; en: string; bn: string; hintEn: string; hintBn: string }> = {
  active: {
    statuses: ["open_for_bidding", "bidding_closed"],
    en: "Active orders", bn: "সক্রিয় অর্ডার",
    hintEn: "Orders that are open for bidding or waiting for your decision.",
    hintBn: "যে অর্ডারগুলোতে বিড চলছে বা আপনার সিদ্ধান্তের অপেক্ষায়।",
  },
  assigned: {
    statuses: ["assigned", "pickup_scheduled", "picked_up", "in_transit", "delivered"],
    en: "Assigned orders", bn: "অ্যাসাইন করা অর্ডার",
    hintEn: "Deliveries in progress with a selected transporter.",
    hintBn: "নির্বাচিত ট্রান্সপোর্টারের সাথে চলমান ডেলিভারি।",
  },
  completed: {
    statuses: ["completed"], en: "Completed orders", bn: "সম্পন্ন অর্ডার",
    hintEn: "Deliveries you confirmed.", hintBn: "আপনি যেসব ডেলিভারি নিশ্চিত করেছেন।",
  },
  cancelled: {
    statuses: ["cancelled", "expired"], en: "Cancelled orders", bn: "বাতিল অর্ডার",
    hintEn: "Cancelled or expired orders.", hintBn: "বাতিল বা মেয়াদোত্তীর্ণ অর্ডার।",
  },
};

export async function SellerStatusList({
  view, searchParams,
}: { view: keyof typeof VIEWS; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const v = VIEWS[view];
  const user = await requireRole("seller");
  const locale = await getLocale();
  const bn = locale === "bn";
  const sp = await searchParams;
  const page = Number(typeof sp.page === "string" ? sp.page : 1) || 1;

  return (
    <div>
      <PageHeader
        title={bn ? v.bn : v.en}
        subtitle={bn ? v.hintBn : v.hintEn}
        actions={<Link href="/seller/orders" className="btn-outline">{bn ? "সব অর্ডার" : "All orders"}</Link>}
      />
      <Flash searchParams={searchParams} locale={locale} />
      <div className="card p-4 sm:p-5">
        <OrderTable
          role="seller"
          basePath={`/seller/orders/${view}`}
          params={{ role: "seller", userId: user.id, statuses: v.statuses, page }}
          emptyTitle={bn ? "এই তালিকায় কিছু নেই।" : "Nothing in this list."}
          emptyHint={bn ? "অন্য তালিকা দেখুন বা নতুন অর্ডার দিন।" : "Check another list or post a new order."}
          emptyAction={<Link href="/seller/orders/create" className="btn-primary btn-sm">{bn ? "নতুন অর্ডার" : "New order"}</Link>}
        />
      </div>
    </div>
  );
}
