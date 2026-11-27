/**
 * AuthModal — delegates entirely to the Clerk sign-in flow.
 *
 * The old custom OTP / Google OAuth dialog has been removed. All sign-in is
 * now handled by Clerk's hosted components at /sign-in and /sign-up.
 *
 * The context API (AuthModalProvider, useAuthModal, openAuthModal,
 * closeAuthModal) is preserved so existing callers need no changes.
 */

import React, { createContext, useContext, useCallback } from "react";

interface AuthModalContextType {
  isOpen: boolean;
  openAuthModal: (message?: string) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const openAuthModal = useCallback((_message?: string) => {
    const currentPath = window.location.pathname + window.location.search;
    const redirect = currentPath && currentPath !== "/" && currentPath !== "/sign-in"
      ? `?redirect_url=${encodeURIComponent(currentPath)}`
      : "";
    window.location.href = `/sign-in${redirect}`;
  }, []);

  const closeAuthModal = useCallback(() => {
    // No-op — Clerk manages its own modal state.
  }, []);

  return (
    <AuthModalContext.Provider value={{ isOpen: false, openAuthModal, closeAuthModal }}>
      {children}
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const context = useContext(AuthModalContext);
  if (context === undefined) {
    throw new Error("useAuthModal must be used within an AuthModalProvider");
  }
  return context;
}
