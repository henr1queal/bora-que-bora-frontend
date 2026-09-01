"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, type Session } from "./auth-context";

/**
 * Sessão vive em sessionStorage (sobrevive a F5 na mesma aba, some ao fechá-la).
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
