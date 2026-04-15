"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getToken, useToken } from "@/lib/clientAuth";

export function useProtectedRoute(redirectTo = "/auth/login") {
  const router = useRouter();
  const token = useToken();
  const redirected = useRef(false);

  useEffect(() => {
    const currentToken = token ?? getToken();
    if (currentToken) {
      redirected.current = false;
      return;
    }

    if (redirected.current) return;
    redirected.current = true;
    router.replace(redirectTo);
  }, [redirectTo, router, token]);

  return token;
}
