"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, PartyPopper } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { cn } from "@/lib/utils";
import { listMyOrders, requestRefund } from "@/lib/api/core-client";
import { consumeCheckoutOrders } from "@/lib/checkout-return";
import { OrderTicketsList } from "@/components/order-tickets-list";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCurrencyBRL, formatDateTime, formatOrderStatus, formatRefundPolicy } from "@/lib/format";
import type { OrderOutput, OrderStatus, Page } from "@/lib/types";

const STATUS_VARIANT: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
  PENDING: "outline",
  PAID: "default",
  FAILED: "destructive",
  REFUNDED: "secondary",
  CANCELLED: "secondary",
  REFUND_FAILED: "destructive",
};

export default function OrdersPage() {
  const session = useRequireSession();
  const [pageData, setPageData] = useState<Page<OrderOutput> | null>(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [refundDialogOrderId, setRefundDialogOrderId] = useState<string | null>(null);
  const [highlightedOrderIds, setHighlightedOrderIds] = useState<string[]>([]);

  // Só existe porque a Asaas não devolve o pedido específico no retorno do pagamento — ver
  // src/lib/checkout-return.ts. Lido (e limpo) uma única vez, na primeira montagem da página.
  useEffect(() => {
    setHighlightedOrderIds(consumeCheckoutOrders());
  }, []);

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    listMyOrders(page, 10).then((result) => {
      setLoading(false);
      if (result.ok) setPageData(result.data);
    });
  }, [session, page]);

  async function handleRefund(orderId: string) {
    setRefundingId(orderId);
    const result = await requestRefund(orderId);
    setRefundingId(null);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setRefundDialogOrderId(null);
    toast.success("Estorno solicitado. Você será notificado quando for concluído.");
    listMyOrders(page, 10).then((r) => {
      if (r.ok) setPageData(r.data);
    });
  }

  if (!session) return <AuthRedirecting />;

  const highlightedSet = new Set(highlightedOrderIds);
  const sortedContent = pageData
    ? [...pageData.content].sort((a, b) => Number(highlightedSet.has(b.id)) - Number(highlightedSet.has(a.id)))
    : [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Meus pedidos</h1>

      {highlightedOrderIds.length > 0 && (
        <Alert className="mb-6 border-primary/40 bg-primary/5">
          <PartyPopper className="size-4" />
          <AlertTitle>Pedidos desta compra</AlertTitle>
          <AlertDescription>
            Destacamos abaixo o{highlightedOrderIds.length > 1 ? "s pedidos" : " pedido"} que você acabou
            de fazer. Se comprou mais de um tipo de ingresso, cada tipo vira um pedido separado.
          </AlertDescription>
        </Alert>
      )}

      {loading && !pageData ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : !pageData || pageData.content.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center text-muted-foreground">
          Você ainda não tem pedidos.
          <div className="mt-4">
            <Button variant="outline" asChild>
              <Link href="/">Ver eventos</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedContent.map((order) => (
            <div
              key={order.id}
              className={cn(
                "rounded-xl border bg-card p-4 shadow-sm",
                highlightedSet.has(order.id) && "border-primary ring-2 ring-primary/30"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm text-muted-foreground">{formatDateTime(order.createdAt)}</p>
                  <p className="font-medium">{order.eventName ?? "Evento"}</p>
                  <p className="text-sm text-muted-foreground">
                    {order.quantity}x {order.ticketTypeName ?? "ingresso"}
                    {order.batchName && ` · ${order.batchName}`} · {formatCurrencyBRL(order.totalAmount)}
                  </p>
                  {order.couponCode && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400">
                      Cupom {order.couponCode} · -{formatCurrencyBRL(order.discountAmount)}
                    </p>
                  )}
                </div>
                <Badge variant={STATUS_VARIANT[order.status]}>{formatOrderStatus(order.status)}</Badge>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-muted-foreground sm:grid-cols-4">
                <div>
                  <dt className="text-xs uppercase">Subtotal</dt>
                  <dd>{formatCurrencyBRL(order.subtotalAmount)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase">Taxa de serviço</dt>
                  <dd>{formatCurrencyBRL(order.serviceFeeAmount)}</dd>
                </div>
                <div>
                  <dt className="text-xs uppercase">Total</dt>
                  <dd className="font-medium text-foreground">{formatCurrencyBRL(order.totalAmount)}</dd>
                </div>
                {order.status === "PENDING" && order.paymentUrl && (
                  <div className="flex items-end">
                    <Button size="sm" asChild className="bg-cta text-cta-foreground hover:bg-cta/90">
                      <a href={order.paymentUrl}>Pagar agora</a>
                    </Button>
                  </div>
                )}
              </dl>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Link href={`/eventos/${order.eventId}`} className="text-sm text-primary hover:underline">
                    Ver evento
                  </Link>
                  {order.status === "PAID" && (
                    <button
                      type="button"
                      className="text-sm text-primary hover:underline"
                      onClick={() => setExpandedOrderId(expandedOrderId === order.id ? null : order.id)}
                    >
                      {expandedOrderId === order.id ? "Ocultar ingressos" : "Ver ingressos"}
                    </button>
                  )}
                </div>
                {order.status === "PAID" && (
                  <Dialog
                    open={refundDialogOrderId === order.id}
                    onOpenChange={(next) => setRefundDialogOrderId(next ? order.id : null)}
                  >
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline" disabled={refundingId === order.id}>
                        Solicitar estorno
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Solicitar estorno deste pedido?</DialogTitle>
                        <DialogDescription>
                          O estorno é processado de forma assíncrona.{" "}
                          {order.refundCutoffHours != null
                            ? formatRefundPolicy(order.refundCutoffHours)
                            : "Só é possível dentro do prazo combinado com a produtora."}
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <Button
                          variant="destructive"
                          onClick={() => handleRefund(order.id)}
                          disabled={refundingId === order.id}
                        >
                          {refundingId === order.id ? "Solicitando..." : "Sim, solicitar estorno"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
              {expandedOrderId === order.id && (
                <div className="mt-3 border-t pt-3">
                  <OrderTicketsList orderId={order.id} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {pageData && pageData.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {page + 1} de {pageData.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={pageData.last}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
}
