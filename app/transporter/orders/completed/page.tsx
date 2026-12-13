import { TransporterAssignments } from "@/components/transporter-assignments";

export default function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <TransporterAssignments view="completed" searchParams={searchParams} />;
}
