"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getCurrentSession } from "@/lib/api/core-client";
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

  // Sessão vive só no cookie HttpOnly do core-api — não temos acesso ao valor no JS. No mount,
  // tentamos restaurar via GET /auth/me (autentica só com o access token; se ele já venceu, o
  // retry-on-401 de request() cai em /auth/refresh sozinho). Usar getCurrentSession() em vez de
  // bater direto em /auth/refresh aqui é essencial: o refresh token é de uso único (rotaciona e
  // invalida o anterior na hora) — se batêssemos em /auth/refresh incondicionalmente a cada
  // mount/aba, duas abas abertas quase ao mesmo tempo (ou um F5 duplo) fariam a segunda perder a
  // sessão com "expirada" mesmo válida, por corrida no mesmo token. Era essa a causa real de
  // "sessão expira do nada" reportada em produção.
  useEffect(() => {
    let cancelled = false;
    getCurrentSession().then((result) => {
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
      getCurrentSession().then((result) => {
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
