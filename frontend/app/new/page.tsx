import { requireOnboardedUser } from "@/lib/api-server";
import BeobachteteObjekte from "./BeobachteteObjekte";

export default async function ObjektBeobachtenPage() {
  await requireOnboardedUser();
  return <BeobachteteObjekte />;
}
