import { SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyNote } from "@/components/empty-note";
import { buttonVariants } from "@/components/ui/button";
import { getT } from "@/lib/i18n-server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="space-y-4 text-center">
      <EmptyNote icon={SearchX} text={t.pageNotFound} />
      <Link href="/" className={buttonVariants({ variant: "outline" })}>{t.toHome}</Link>
    </div>
  );
}
