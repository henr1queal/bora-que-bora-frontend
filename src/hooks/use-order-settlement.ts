"use client";

import { useEffect, useRef, useState } from "react";
import { listMyOrders } from "@/lib/api/core-client";
import type { OrderOutput } from "@/lib/types";

export type SettlementPhase = "polling" | "uncertain" | "paid" | "settled-unpaid" | "timed-out";

const POLL_INTERVAL_MS = 2500;
const MAX_ATTEMPTS = 48; // ~2 minutos no total
// Não existe checagem síncrona contra a Asaas — o que o banco tem no momento é sempre o que
// temos. Um status FAILED/CANCELLED/REFUNDED visto uma única vez pode ser um instante antes de um
// webhook atrasado confirmar PAID de verdade (corrida real entre o redirect do navegador e o
// webhook chegando). Por isso continua pollando por mais essa janela antes de desistir de vez, em
// vez de declarar falha na primeira leitura.
const GRACE_MS = 20_000;

/**
 * Acompanha o pagamento de UMA reserva via polling de /orders/me (não existe GET /orders/{id}).
 * `active` controla se o polling deve rodar agora (ex: só quando é o item atual da fila).
 */
export function useOrderSettlement(reservationId: string | undefined, active: boolean) {
  const [order, setOrder] = useState<OrderOutput | null>(null);
  const [phase, setPhase] = useState<SettlementPhase>("polling");

  useEffect(() => {
    if (!active || !reservationId) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let uncertainSince: number | null = null;
    let attempts = 0;

    setOrder(null);
    setPhase("polling");

    async function poll() {
      const result = await listMyOrders(0, 20);
      if (cancelled) return;

      let nextPhase: SettlementPhase = "polling";

      if (result.ok) {
        const found = result.data.content.find((o) => o.reservationId === reservationId);
        if (found) {
          setOrder(found);
          if (found.status === "PAID") {
            setPhase("paid");
            return; // terminal — para de pollar
          }
          if (found.status !== "PENDING") {
            if (uncertainSince === null) uncertainSince = Date.now();
            if (Date.now() - uncertainSince >= GRACE_MS) {
              setPhase("settled-unpaid");
              return; // terminal — para de pollar
            }
            nextPhase = "uncertain";
          } else {
            uncertainSince = null;
          }
        }
      }

      setPhase(nextPhase);
      attempts += 1;
      if (attempts >= MAX_ATTEMPTS) {
        setPhase("timed-out");
        return; // terminal — para de pollar
      }
      timeoutId = setTimeout(poll, POLL_INTERVAL_MS);
    }

    poll();
    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [active, reservationId]);

  return { order, phase };
}
