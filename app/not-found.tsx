import { SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyNote } from "@/components/empty-note";
import { getT } from "@/lib/i18n-server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="space-y-3 text-center">
      <EmptyNote icon={SearchX} text={t.pageNotFound} />
      <Link href="/" className="inline-block font-semibold text-primary underline-offset-4 hover:underline">{t.toHome}</Link>
    </div>
  );
}
