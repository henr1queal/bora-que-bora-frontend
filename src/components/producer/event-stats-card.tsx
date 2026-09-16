"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getEventStats } from "@/lib/api/core-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrencyBRL } from "@/lib/format";
import type { EventStatsOutput } from "@/lib/types";

export function EventStatsCard({ eventId }: { eventId: string }) {
  const [stats, setStats] = useState<EventStatsOutput | null>(null);

  useEffect(() => {
    let cancelled = false;
    getEventStats(eventId).then((result) => {
      if (!cancelled && result.ok) setStats(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  if (!stats) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const items = [
    { label: "Ingressos vendidos", value: stats.ticketsSold.toString() },
    { label: "Pedidos pagos", value: stats.ordersPaid.toString() },
    { label: "Pedidos aguardando pagamento", value: stats.ordersPending.toString() },
    { label: "Já recebido", value: formatCurrencyBRL(stats.amountReceived) },
    { label: "A receber (pedidos pendentes)", value: formatCurrencyBRL(stats.amountPending) },
    { label: "Pedidos pagos com cupom", value: stats.ordersWithCoupon.toString() },
    { label: "Total descontado em cupons", value: formatCurrencyBRL(stats.totalDiscountAmount) },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Card key={item.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{item.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold tracking-tight">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Os valores são a parte da produtora (sem a taxa de serviço, que fica com a plataforma).
        &quot;A receber&quot; é uma estimativa — pedidos pendentes ainda podem falhar ou expirar antes de
        serem pagos.
      </p>
    </div>
  );
}
