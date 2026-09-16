"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { listEventOrders } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrencyBRL, formatDateTime, formatOrderStatus } from "@/lib/format";
import type { OrderOutput, OrderStatus, Page } from "@/lib/types";

const STATUS_VARIANT: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
  PENDING: "outline",
  PAID: "default",
  FAILED: "destructive",
  REFUNDED: "secondary",
  CANCELLED: "secondary",
  REFUND_FAILED: "destructive",
};

export function EventOrdersList({ eventId }: { eventId: string }) {
  const [pageData, setPageData] = useState<Page<OrderOutput> | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listEventOrders(eventId, page, 20).then((result) => {
      if (cancelled) return;
      setLoading(false);
      if (result.ok) setPageData(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, page]);

  if (loading && !pageData) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!pageData || pageData.content.length === 0) {
    return <p className="py-8 text-center text-muted-foreground">Ainda não há pedidos pra esse evento.</p>;
  }

  return (
    <div className="space-y-3">
      {pageData.content.map((order) => (
        <div key={order.id} className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">{order.buyerName ?? "Comprador não identificado"}</p>
              <p className="text-sm text-muted-foreground">{order.buyerEmail}</p>
            </div>
            <Badge variant={STATUS_VARIANT[order.status]}>{formatOrderStatus(order.status)}</Badge>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>
              {order.quantity}x {order.ticketTypeName ?? "ingresso"} · {formatCurrencyBRL(order.totalAmount)}
            </span>
            <span>{formatDateTime(order.createdAt)}</span>
          </div>
        </div>
      ))}

      {pageData.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {page + 1} de {pageData.totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={pageData.last} onClick={() => setPage((p) => p + 1)}>
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
}
