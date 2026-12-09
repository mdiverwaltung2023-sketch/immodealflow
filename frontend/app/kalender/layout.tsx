import { requireOnboardedUser } from "@/lib/api-server";
import type { ReactNode } from "react";

export default async function KalenderLayout({ children }: { children: ReactNode }) {
  await requireOnboardedUser();
  return <>{children}</>;
}
