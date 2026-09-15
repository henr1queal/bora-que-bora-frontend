"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { NotFoundState } from "@/components/not-found-state";
import { getPlatformStats } from "@/lib/api/core-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrencyBRL } from "@/lib/format";
import type { PlatformStatsOutput } from "@/lib/types";

export default function PlatformStatsPage() {
  const session = useRequireSession();
  const { session: authSession } = useAuth();
  const [stats, setStats] = useState<PlatformStatsOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authSession || authSession.role !== "ROOT") return;
    getPlatformStats().then((result) => {
      if (result.ok) setStats(result.data);
      else setError(result.message);
    });
  }, [authSession]);

  if (!session) return <AuthRedirecting />;
  if (authSession && authSession.role !== "ROOT") {
    return <NotFoundState backHref="/" backLabel="Voltar ao início" />;
  }

  const rows = stats
    ? [
        { label: "Ingressos vendidos", value: String(stats.ticketsSold) },
        { label: "Pedidos pagos", value: String(stats.ordersPaid) },
        { label: "Faturamento bruto", value: formatCurrencyBRL(stats.grossRevenue) },
        { label: "Lucro da plataforma", value: formatCurrencyBRL(stats.platformProfit) },
        { label: "Repassado às produtoras", value: formatCurrencyBRL(stats.producerPayout) },
      ]
    : [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link href="/admin" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:underline">
        <ArrowLeft className="size-4" />
        Voltar pro painel administrativo
      </Link>

      <h1 className="mb-6 text-2xl font-bold tracking-tight">Números da plataforma</h1>

      {error ? (
        <p className="text-destructive">{error}</p>
      ) : !stats ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium text-muted-foreground">
              Sempre baseado em pedidos já pagos
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {rows.map((row) => (
              <div key={row.label} className="flex items-center justify-between border-b pb-2 last:border-0 last:pb-0">
                <span className="text-sm text-muted-foreground">{row.label}</span>
                <span className="font-semibold tabular-nums">{row.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
