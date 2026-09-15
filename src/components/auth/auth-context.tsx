"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { refreshSession as refreshSessionApi } from "@/lib/api/core-client";
import type { UserOutput } from "@/lib/api/core-client";

export type Session = UserOutput;

interface AuthContextValue {
  session: Session | null;
  /** false até a tentativa inicial de restaurar a sessão (via cookie) terminar. */
  isHydrated: boolean;
  setSession: (user: UserOutput) => void;
  clearSession: () => void;
  setCompanyId: (companyId: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Sessão vive só no cookie HttpOnly do core-api — não temos acesso ao valor no JS.
  // No mount, tentamos restaurar chamando /auth/refresh: se o cookie de refresh for válido,
  // ele rotaciona e devolve os dados do usuário; se não, seguimos deslogados.
  useEffect(() => {
    let cancelled = false;
    refreshSessionApi().then((result) => {
      if (cancelled) return;
      if (result.ok) setSessionState(result.data);
      setIsHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sem isso, a sessão em memória nunca se atualiza depois do mount — se outra conta logar nesta
  // mesma aba (ou outra aba do mesmo navegador) enquanto esta fica em segundo plano, ao voltar o
  // foco ela continua mostrando os dados da sessão antiga até um F5 completo (ex.: nome errado no
  // checkout). Revalida ao reganhar foco, com um intervalo mínimo pra não disparar toda hora ao
  // trocar de aba rapidamente.
  useEffect(() => {
    const MIN_INTERVAL_MS = 30_000;
    let lastCheck = Date.now();

    function revalidateOnFocus() {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastCheck < MIN_INTERVAL_MS) return;
      lastCheck = Date.now();
      refreshSessionApi().then((result) => {
        setSessionState(result.ok ? result.data : null);
      });
    }

    document.addEventListener("visibilitychange", revalidateOnFocus);
    return () => document.removeEventListener("visibilitychange", revalidateOnFocus);
  }, []);

  const setSession = useCallback((user: UserOutput) => {
    setSessionState(user);
  }, []);

  const clearSession = useCallback(() => {
    setSessionState(null);
  }, []);

  const setCompanyId = useCallback((companyId: string) => {
    setSessionState((prev) => (prev ? { ...prev, companyId } : prev));
  }, []);

  const value = useMemo(
    () => ({ session, isHydrated, setSession, clearSession, setCompanyId }),
    [session, isHydrated, setSession, clearSession, setCompanyId]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro de <AuthProvider>.");
  return ctx;
}
