export function translateSupabaseError(error: unknown, fallback = "Une erreur est survenue."): string {
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error && typeof (error as { message: unknown }).message === "string"
        ? (error as { message: string }).message
        : "";

  if (!rawMessage) return fallback;
  const lower = rawMessage.toLowerCase();

  if (lower.includes("invalid login credentials")) {
    return "Email ou mot de passe incorrect.";
  }
  if (lower.includes("email not confirmed")) {
    return "Votre adresse email n'a pas encore été confirmée. Vérifiez votre boîte de réception.";
  }
  if (lower.includes("user already registered")) {
    return "Un compte existe déjà avec cette adresse email.";
  }
  if (lower.includes("password should be at least")) {
    return "Le mot de passe doit contenir au moins 6 caractères.";
  }
  if (lower.includes("rate limit") || lower.includes("for security purposes")) {
    return "Trop de tentatives rapprochées. Veuillez patienter une minute avant de réessayer.";
  }
  if (lower.includes("unable to validate email address") || lower.includes("invalid email")) {
    return "Veuillez saisir une adresse email valide.";
  }
  if (lower.includes("failed to fetch") || lower.includes("networkerror")) {
    return "Connexion au serveur impossible. Vérifiez votre réseau ou l'état du service.";
  }
  if (lower.includes("cannot coerce the result to a single json object")) {
    return "Élément introuvable ou lien expiré.";
  }
  return rawMessage;
}
