import React from "react";
import { AuthForm } from "../components/AuthForm";
import { useAuth } from "../store/AuthContext";

interface LoginScreenProps {
  onNavigateToRegister: () => void;
}

export function LoginScreen({ onNavigateToRegister }: LoginScreenProps) {
  const { signIn } = useAuth();

  return (
    <AuthForm
      title="Sign in to ReelVault"
      subtitle="Access your saved Reels, notes, and daily rediscovery queue."
      passwordLabel="Password"
      passwordPlaceholder="Enter your password"
      passwordAutoComplete="password"
      submitLabel="Sign In"
      footerPrompt="New to ReelVault?"
      footerLinkLabel="Create an account"
      onSubmit={signIn}
      onFooterPress={onNavigateToRegister}
    />
  );
}
