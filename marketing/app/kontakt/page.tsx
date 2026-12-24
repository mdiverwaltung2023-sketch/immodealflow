import type { Metadata } from "next";
import { KontaktView } from "@/components/kontakt/KontaktView";

export const metadata: Metadata = {
  title: "Kontakt",
  description: "Kontakt zu Infinity Oikos — MD Baukonzept UG (haftungsbeschränkt), Krefeld.",
  alternates: { canonical: "/kontakt" },
};

export default function KontaktPage() {
  return <KontaktView />;
}
