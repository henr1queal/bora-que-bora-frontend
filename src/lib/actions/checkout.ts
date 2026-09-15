"use server";

import * as core from "@/lib/api/core";
import { ApiError, type ApiResult } from "@/lib/api/http";
import type { AgeRating } from "@/lib/types";

export interface CheckoutSummary {
  reservationId: string;
  eventId: string;
  eventName: string;
  ageRating: AgeRating | null;
  ticketTypeId: string;
  ticketTypeName: string;
  batchId: string;
  batchName: string;
  unitPrice: string;
  quantity: number;
  expiresAt: string;
}

export interface CheckoutSummaryInput {
  reservationId: string;
  eventId: string;
  ticketTypeId: string;
  batchId: string;
  quantity: number;
  expiresAt: string;
}

async function loadSummary(input: CheckoutSummaryInput): Promise<CheckoutSummary> {
  const [event, ticketTypes, batches] = await Promise.all([
    core.getEvent(input.eventId),
    core.listTicketTypes(input.eventId),
    core.listBatches(input.ticketTypeId),
  ]);

  const ticketType = ticketTypes.find((t) => t.id === input.ticketTypeId);
  const batch = batches.find((b) => b.id === input.batchId);

  if (!ticketType || !batch) {
    throw new ApiError(404, "Não encontramos os dados de um dos ingressos da sua reserva.");
  }

  return {
    reservationId: input.reservationId,
    eventId: event.id,
    eventName: event.name,
    ageRating: event.ageRating,
    ticketTypeId: ticketType.id,
    ticketTypeName: ticketType.name,
    batchId: batch.id,
    batchName: batch.name,
    unitPrice: batch.price,
    quantity: input.quantity,
    expiresAt: input.expiresAt,
  };
}

/** Recarrega os dados server-side pra montar o resumo do checkout — não confia em nada vindo do client. */
export async function getCheckoutSummariesAction(
  items: CheckoutSummaryInput[]
): Promise<ApiResult<CheckoutSummary[]>> {
  try {
    const data = await Promise.all(items.map(loadSummary));
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) return { ok: false, status: err.status, message: err.message };
    return { ok: false, status: 500, message: "Não foi possível carregar os dados da reserva." };
  }
}
