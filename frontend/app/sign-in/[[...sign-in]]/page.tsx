import { SignIn } from "@clerk/nextjs";
import { AuthSeite } from "@/components/AuthSeite";
import { authElements } from "@/lib/clerk-stil";

export const metadata = { title: "Anmelden · Infinity Oikos", robots: { index: false } };

export default function SignInPage() {
  return (
    <AuthSeite art="anmelden" titel="Willkommen zurück." text="Melden Sie sich bei Ihrem Konto an.">
      {/* fallback statt force: ein mitgegebenes redirect_url (Investor-Paket, Website) muss gewinnen */}
      <SignIn appearance={{ elements: authElements }} signUpUrl="/sign-up" fallbackRedirectUrl="/dashboard" />
    </AuthSeite>
  );
}
