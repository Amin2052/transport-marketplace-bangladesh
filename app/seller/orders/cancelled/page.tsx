import { SellerStatusList } from "@/components/seller-status-list";

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <SellerStatusList view="cancelled" searchParams={searchParams} />;
}
