import React from 'react';
const _jsxFileName = "src\\pages\\providers.tsx";"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import Loader from "@/components/Loader";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      retry: (failureCount, error) =>
        failureCount < 2 && (!error?.statusCode || error.statusCode >= 500),
      retryDelay: (attempt) => Math.min(4000, 800 * 2 ** attempt),
    },
  },
});

export default function ClientProviders({
  children,
}) {
  const checkSession = useAuthStore((state) => state.checkSession);
  const initialized = useAuthStore((state) => state.initialized);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    if (!mounted) return;
    
    const applyTheme = () => {
      // Force disable dark mode by removing the "dark" class unconditionally
      document.documentElement.classList.remove("dark");
    };

    applyTheme();

    const handleAuthChanged = (e) => {
      if (e && e.type === "storage") {
        // Ignore synthetic same-tab `new Event("storage")` and non-token keys to prevent cross-tab /auth/me loops.
        if (!e.key || e.key !== "accessToken") return;
      }
      checkSession();
    };

    window.addEventListener("auth-changed", handleAuthChanged);
    window.addEventListener("storage", handleAuthChanged);
    window.addEventListener("theme-changed", applyTheme);
    
    // Listen for matchMedia changes for system theme
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaQuery.addEventListener("change", applyTheme);

    return () => {
      window.removeEventListener("auth-changed", handleAuthChanged);
      window.removeEventListener("storage", handleAuthChanged);
      window.removeEventListener("theme-changed", applyTheme);
      mediaQuery.removeEventListener("change", applyTheme);
    };
  }, [checkSession, mounted]);

  if (!mounted || !initialized) {
    return (
      React.createElement('div', { className: "flex min-h-screen items-center justify-center bg-background"    , __self: this, __source: {fileName: _jsxFileName, lineNumber: 48}}
        , React.createElement(Loader)
      )
    );
  }

  return (
    React.createElement(QueryClientProvider, { client: queryClient, __self: this, __source: {fileName: _jsxFileName, lineNumber: 55}}
      , children
    )
  );
}
