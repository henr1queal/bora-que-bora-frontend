"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, type Session } from "./auth-context";

/**
 * Sessão vive em cookie HttpOnly (accessToken/refreshToken) — nunca em sessionStorage/localStorage,
 * o valor não é acessível via JS. AuthProvider restaura via POST /auth/refresh no mount.
 * Só redireciona pro login depois que o AuthProvider terminou de tentar restaurar a sessão
 * (isHydrated) — sem isso, o redirect podia disparar antes da leitura do sessionStorage terminar.
 * Use no topo de qualquer página autenticada; enquanto `session` for null, renderize <AuthRedirecting />.
 */
export function useRequireSession(): Session | null {
  const { session, isHydrated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isHydrated && !session) {
      router.replace(`/entrar?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [session, isHydrated, pathname, router]);

  return session;
}
