import React from "react";
import { AuthForm } from "../components/AuthForm";
import { useAuth } from "../store/AuthContext";

interface RegisterScreenProps {
  onNavigateToLogin: () => void;
}

export function RegisterScreen({ onNavigateToLogin }: RegisterScreenProps) {
  const { signUp } = useAuth();

  return (
    <AuthForm
      title="Create your vault"
      subtitle="Organize Reels by topic, add private notes, and revisit them later."
      passwordLabel="Password (12+ characters)"
      passwordPlaceholder="At least 12 characters"
      passwordAutoComplete="new-password"
      minPasswordLength={12}
      submitLabel="Create Account"
      footerPrompt="Already have an account?"
      footerLinkLabel="Sign in"
      onSubmit={signUp}
      onFooterPress={onNavigateToLogin}
    />
  );
}
