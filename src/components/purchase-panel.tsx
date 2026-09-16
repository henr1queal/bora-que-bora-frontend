"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ShoppingCart, Ban, Minus, Plus, Sparkles } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { bookTicketsAction } from "@/lib/actions/purchase";
import { checkoutCart, type ReservedLineItem } from "@/lib/cart";
import { rememberReferralCode } from "@/lib/referral";
import { SERVICE_FEE_PERCENTAGE } from "@/lib/constants";
import { formatBatchStatus, formatCurrencyBRL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AGE_RATING_COLORS, AGE_RATING_LABELS } from "@/lib/types";
import type { AgeRating, BatchOutput, EventStatus, TicketTypeOutput } from "@/lib/types";

interface TicketTypeWithBatches {
  ticketType: TicketTypeOutput;
  batches: BatchOutput[];
}

export function PurchasePanel({
  eventId,
  eventStatus,
  ticketTypes,
  ageRating,
}: {
  eventId: string;
  eventStatus: EventStatus;
  ticketTypes: TicketTypeWithBatches[];
  ageRating: AgeRating | null;
}) {
  const { session } = useAuth();
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [isPending, startTransition] = useTransition();

  // window.location direto (não useSearchParams) — evita exigir Suspense na página do evento, que
  // é SSR/ISR. Só precisa rodar uma vez, não reage a navegação — atribuição "last touch" por evento.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref) rememberReferralCode(eventId, ref);
  }, [eventId]);

  if (eventStatus === "CANCELLED") {
    return null;
  }

  if (ticketTypes.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Nenhum tipo de ingresso disponível pra este evento ainda.
      </div>
    );
  }

  function setQuantity(ticketTypeId: string, quantity: number) {
    setQuantities((prev) => ({ ...prev, [ticketTypeId]: quantity }));
  }

  const cartLines = ticketTypes
    .map(({ ticketType, batches }) => {
      const quantity = quantities[ticketType.id] ?? 0;
      const activeBatch = batches.find((b) => b.status === "ACTIVE");
      if (quantity <= 0 || !activeBatch) return null;
      return { ticketType, batch: activeBatch, quantity };
    })
    .filter((line): line is { ticketType: TicketTypeOutput; batch: BatchOutput; quantity: number } =>
      Boolean(line)
    );

  const subtotal = cartLines.reduce((sum, line) => sum + Number(line.batch.price) * line.quantity, 0);
  // Prévia — o valor cobrado de verdade é sempre recalculado no worker-bookings na hora da reserva.
  const serviceFee = Math.round(subtotal * (SERVICE_FEE_PERCENTAGE / 100) * 100) / 100;
  const total = subtotal + serviceFee;

  function handleCheckout() {
    if (!session) {
      toast.info("Faça login ou crie uma conta pra continuar a compra.");
      router.push(`/entrar?redirect=${encodeURIComponent(`/eventos/${eventId}`)}`);
      return;
    }

    startTransition(async () => {
      const results = await Promise.all(
        cartLines.map(async (line) => {
          const result = await bookTicketsAction({
            eventId,
            ticketTypeId: line.ticketType.id,
            quantity: line.quantity,
          });
          return { line, result };
        })
      );

      const reserved: ReservedLineItem[] = [];
      let failures = 0;
      for (const { line, result } of results) {
        if (result.ok) {
          reserved.push({
            eventId,
            ticketTypeId: line.ticketType.id,
            batchId: result.data.batchId,
            quantity: result.data.quantity,
            reservationId: result.data.reservationId,
            expiresAt: result.data.expiresAt,
          });
        } else {
          failures += 1;
          toast.error(`${line.ticketType.name}: ${result.message}`);
        }
      }

      if (reserved.length === 0) return;
      if (failures > 0) {
        toast.info("Seguindo com os ingressos que deram certo — os outros não foram reservados.");
      }

      checkoutCart.write(reserved);
      router.push("/checkout");
    });
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-md">
      <div className="border-b p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Ingressos</h2>
          {ageRating && (
            <Badge className={AGE_RATING_COLORS[ageRating]}>{AGE_RATING_LABELS[ageRating]}</Badge>
          )}
        </div>
      </div>

      <div className="divide-y">
        {ticketTypes.map(({ ticketType, batches }) => (
          <TicketTypeRow
            key={ticketType.id}
            ticketType={ticketType}
            batches={batches}
            quantity={quantities[ticketType.id] ?? 0}
            onQuantityChange={(q) => setQuantity(ticketType.id, q)}
          />
        ))}
      </div>

      {cartLines.length > 0 && (
        <div className="space-y-3 border-t bg-muted/30 p-4">
          <div className="space-y-1 text-sm">
            {cartLines.map((line) => (
              <div key={line.ticketType.id} className="flex justify-between text-muted-foreground">
                <span>
                  {line.quantity}x {line.ticketType.name}
                </span>
                <span className="tabular-nums">{formatCurrencyBRL(Number(line.batch.price) * line.quantity)}</span>
              </div>
            ))}
            <div className="flex justify-between text-muted-foreground">
              <span>Taxa de serviço ({SERVICE_FEE_PERCENTAGE}%)</span>
              <span className="tabular-nums">{formatCurrencyBRL(serviceFee)}</span>
            </div>
          </div>
          <div className="flex items-center justify-between border-t pt-3 font-bold">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrencyBRL(total)}</span>
          </div>
          <Button
            onClick={handleCheckout}
            disabled={isPending}
            size="lg"
            className="w-full gap-2 bg-cta text-cta-foreground shadow-md shadow-cta/30 hover:bg-cta/90"
          >
            <ShoppingCart className="size-4" />
            {isPending ? "Reservando..." : "Finalizar compra"}
          </Button>
        </div>
      )}
    </div>
  );
}

function TicketTypeRow({
  ticketType,
  batches,
  quantity,
  onQuantityChange,
}: {
  ticketType: TicketTypeOutput;
  batches: BatchOutput[];
  quantity: number;
  onQuantityChange: (quantity: number) => void;
}) {
  const activeBatch = batches.find((b) => b.status === "ACTIVE");
  // Lotes SCHEDULED (futuros) ficam de fora da vitrine pública — preço/data de um lote que ainda
  // nem começou pode mudar. Histórico (esgotado/encerrado) continua visível.
  const history = batches.filter((b) => b.id !== activeBatch?.id && b.status !== "SCHEDULED");

  if (!activeBatch) {
    return (
      <div className="p-4">
        <p className="font-medium">{ticketType.name}</p>
        <p className="mt-1 text-sm text-muted-foreground">Nenhum lote disponível no momento.</p>
      </div>
    );
  }

  const soldOut = activeBatch.quantityAvailable <= 0;
  const maxQuantity = Math.min(10, activeBatch.quantityAvailable);

  return (
    <div className={cn("p-4", quantity > 0 && "bg-primary/[0.04]")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{ticketType.name}</p>
          <Badge className="mt-1 gap-1 border-transparent bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
            <Sparkles className="size-3" />
            Lote atual · {activeBatch.name}
          </Badge>
        </div>
        <span className="shrink-0 text-xl font-bold text-primary">{formatCurrencyBRL(activeBatch.price)}</span>
      </div>

      <div className="mt-3">
        {soldOut ? (
          <Badge variant="outline">Esgotado</Badge>
        ) : (
          <div className="flex items-center gap-1 rounded-lg border bg-background p-1 w-fit">
            <button
              type="button"
              onClick={() => onQuantityChange(Math.max(0, quantity - 1))}
              disabled={quantity <= 0}
              aria-label="Diminuir quantidade"
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                "hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
              )}
            >
              <Minus className="size-3.5" />
            </button>
            <span className="w-7 text-center text-sm font-semibold tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={() => onQuantityChange(Math.min(maxQuantity, quantity + 1))}
              disabled={quantity >= maxQuantity}
              aria-label="Aumentar quantidade"
              className={cn(
                "flex size-7 items-center justify-center rounded-md transition-colors",
                "hover:bg-muted disabled:pointer-events-none disabled:opacity-40"
              )}
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {history.length > 0 && (
        <ul className="mt-3 space-y-1 border-t pt-2">
          {history
            .slice()
            .sort((a, b) => a.sequence - b.sequence)
            .map((batch) => (
              <li key={batch.id} className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Ban className="size-3" />
                  {batch.name} · {formatCurrencyBRL(batch.price)}
                </span>
                <span>{formatBatchStatus(batch.status)}</span>
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}
