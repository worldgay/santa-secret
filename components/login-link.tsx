"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Header sign-in link, hidden on the sign-in page itself. */
export function LoginLink({ label }: { label: string }) {
  if (usePathname() === "/login") return null;
  return (
    <Link href="/login" className="-mr-2 inline-flex h-11 items-center px-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
      {label}
    </Link>
  );
}
