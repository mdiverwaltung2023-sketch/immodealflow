import { SignUp } from "@clerk/nextjs";
import { AuthSeite } from "@/components/AuthSeite";
import { authElements } from "@/lib/clerk-stil";

export const metadata = { title: "Registrieren · Infinity Oikos", robots: { index: false } };

export default function SignUpPage() {
  return (
    <AuthSeite art="registrieren" titel="Konto erstellen." text="Kostenlos starten. Ihre Rolle wählen Sie im nächsten Schritt.">
      <SignUp appearance={{ elements: authElements }} signInUrl="/sign-in" fallbackRedirectUrl="/dashboard" />
    </AuthSeite>
  );
}
