import { SignUp } from "@clerk/nextjs";
import { AuthSeite } from "@/components/AuthSeite";
import { authElements } from "@/lib/clerk-stil";

export const metadata = { title: "Registrieren · Infinity Oikos", robots: { index: false } };

export default function SignUpPage({ searchParams }: { searchParams?: { redirect_url?: string } }) {
  const rechner = !!searchParams?.redirect_url?.includes("/werkzeug/");
  return (
    <AuthSeite art="registrieren" titel="Konto erstellen." text={rechner ? "Kostenlos und ohne Zahlungsdaten. Danach sehen Sie Ihre ganze Auswertung." : "Kostenlos starten. Ihre Rolle wählen Sie im nächsten Schritt."}>
      <SignUp appearance={{ elements: authElements }} signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" />
    </AuthSeite>
  );
}
