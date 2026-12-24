/** Aussehen und deutsche Texte der Clerk-Oberfläche (Login, Registrierung, Kontomenü). */
export const clerkAppearance = {
  variables: {
    colorPrimary: "#b0452a",
    colorText: "#241a16",
    colorTextSecondary: "#6a5d55",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#241a16",
    colorDanger: "#b0183a",
    colorSuccess: "#3a6a45",
    borderRadius: "2px",
    fontFamily: "var(--font-manrope), system-ui, sans-serif",
    fontSize: "0.875rem"
  },
  elements: {
    userButtonPopoverCard: { boxShadow: "0 24px 56px -24px rgba(36,26,22,.28)", border: "1px solid #e6dbcf" }
  }
};

/** Zusätzlich auf den Anmeldeseiten: das Formular steht frei, ohne eigene Karte. */
export const authElements = {
  rootBox: { width: "100%" },
  // overflow/padding: Clerk schneidet sonst links und rechts die Rahmen der Felder ab
  cardBox: { width: "100%", boxShadow: "none", border: "0", borderRadius: "0", overflow: "visible" },
  card: { padding: "0 2px", boxShadow: "none", border: "0", background: "transparent", gap: "1.5rem", overflow: "visible" },
  main: { overflow: "visible" },
  header: { display: "none" },
  footer: { background: "transparent", paddingTop: "1.25rem" },
  footerAction: { padding: "0", justifyContent: "flex-start" },
  footerActionLink: { color: "#b0452a", fontWeight: "600" },
  formFieldLabel: { fontSize: "0.8125rem", fontWeight: "500" },
  formFieldInput: { height: "2.75rem", border: "1px solid #e6dbcf", boxShadow: "none", fontSize: "0.9375rem" },
  formButtonPrimary: { height: "2.75rem", fontWeight: "600", boxShadow: "none", backgroundImage: "none", border: "0", "&::after": { display: "none" } },
  socialButtonsBlockButton: { height: "2.75rem", border: "1px solid #d0c1b2", boxShadow: "none", color: "#241a16", fontWeight: "600" },
  dividerLine: { background: "#e6dbcf" }
};

export const clerkDeutsch = {
  locale: "de-DE",
  socialButtonsBlockButton: "Weiter mit {{provider|titleize}}",
  dividerText: "oder",
  formFieldLabel__emailAddress: "E-Mail-Adresse",
  formFieldLabel__emailAddress_username: "E-Mail-Adresse oder Benutzername",
  formFieldLabel__password: "Passwort",
  formFieldLabel__newPassword: "Neues Passwort",
  formFieldLabel__confirmPassword: "Passwort bestätigen",
  formFieldLabel__firstName: "Vorname",
  formFieldLabel__lastName: "Nachname",
  formFieldInputPlaceholder__emailAddress: "name@beispiel.de",
  formFieldInputPlaceholder__password: "Passwort eingeben",
  formFieldAction__forgotPassword: "Passwort vergessen?",
  formFieldHintText__optional: "optional",
  formButtonPrimary: "Weiter",
  signIn: {
    start: { actionText: "Noch kein Konto?", actionLink: "Jetzt registrieren" },
    password: { title: "Passwort eingeben", subtitle: "Geben Sie das Passwort zu Ihrem Konto ein", actionLink: "Andere Methode verwenden" },
    emailCode: { title: "Prüfen Sie Ihr Postfach", formTitle: "Bestätigungscode", resendButton: "Keinen Code erhalten? Erneut senden" },
    forgotPasswordAlternativeMethods: { title: "Passwort vergessen?", blockButton__resetPassword: "Passwort zurücksetzen", label__alternativeMethods: "Oder mit einer anderen Methode anmelden" },
    alternativeMethods: { title: "Andere Methode verwenden", actionLink: "Hilfe erhalten", blockButton__password: "Mit Passwort anmelden", blockButton__emailCode: "Code an {{identifier}} senden" }
  },
  signUp: {
    start: { actionText: "Schon ein Konto?", actionLink: "Anmelden" },
    emailCode: { title: "E-Mail bestätigen", formTitle: "Bestätigungscode", resendButton: "Keinen Code erhalten? Erneut senden" },
    continue: { title: "Angaben ergänzen", actionText: "Schon ein Konto?", actionLink: "Anmelden" }
  },
  userButton: { action__manageAccount: "Konto verwalten", action__signOut: "Abmelden", action__addAccount: "Konto hinzufügen", action__signOutAll: "Von allen Konten abmelden" },
  backButton: "Zurück"
};
