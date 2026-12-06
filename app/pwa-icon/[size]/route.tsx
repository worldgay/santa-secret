import { notFound } from "next/navigation";
import { appIcon } from "@/lib/app-icon";

// Home-screen icons for the web app manifest.
export async function GET(_: Request, { params }: RouteContext<"/pwa-icon/[size]">) {
  const size = Number((await params).size);
  if (size !== 192 && size !== 512) notFound();
  return appIcon(size);
}
