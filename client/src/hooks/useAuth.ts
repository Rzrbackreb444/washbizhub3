/**
 * Unified Authentication Hook for WashBizHub
 * Uses Clerk as the primary authentication provider.
 */

import { useEffect, useRef } from "react";
import { useUser, useAuth as useClerkAuth, useClerk } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import type { User } from "@shared/schema";
import { getQueryFn, queryClient } from "@/lib/queryClient";

export function useAuth() {
  const { isLoaded, isSignedIn } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const { signOut } = useClerk();

  // Only fetch local DB user when Clerk confirms we are signed in
  // (avoids a 401 while Clerk's session is still loading)
  const { data: user, isLoading: userLoading } = useQuery<User | null>({
    queryKey: ["/api/auth/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
    enabled: isLoaded && isSignedIn === true,
    retry: 1,
    retryDelay: 500,
    staleTime: 30000,
  });

  const logout = async () => {
    try {
      await signOut({ redirectUrl: "/" });
    } catch (e) {
      console.error("Logout error:", e);
    }
    queryClient.clear();
  };

  // Preserve loginWithGoogle for any legacy callers — now routes to Clerk sign-in
  const loginWithGoogle = (_redirectPath: string = "/command-center") => {
    window.location.href = "/sign-in";
  };

  // Auth is resolved when Clerk is loaded AND (not signed in OR user query is done)
  const authResolved =
    isLoaded && (!isSignedIn || !!user || !userLoading);

  return {
    user: user ?? null,
    isLoading: !isLoaded || (isSignedIn === true && userLoading),
    isAuthenticated: isLoaded && isSignedIn === true && !!user,
    authResolved,
    logout,
    loginWithGoogle,
    providers: undefined,
    primaryProvider: "clerk" as const,
    googleEnabled: false,
    emailOtpEnabled: false,
    // Expose Clerk user for components that need it
    clerkUser,
  };
}
