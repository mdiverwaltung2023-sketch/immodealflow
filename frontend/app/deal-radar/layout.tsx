import { requireOnboardedUser } from "@/lib/api-server";
import type { ReactNode } from "react";

export default async function DealRadarLayout({ children }: { children: ReactNode }) {
  await requireOnboardedUser();
  return <>{children}</>;
}
