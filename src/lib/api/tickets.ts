import "server-only";
import { request, type ApiResult } from "./http";
import { requireEnv } from "../env";
import type { BookingOutput } from "../types";

const TICKETS_API_URL = requireEnv("TICKETS_API_URL");

/**
 * booking/checkout hoje NÃO validam JWT — confiam no userId do corpo (lacuna conhecida do backend).
 * Mesmo assim exigimos usuário logado no frontend antes de chamar isso.
 */
export function bookTickets(input: {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  userId: string;
}): Promise<ApiResult<BookingOutput>> {
  return request<BookingOutput>(TICKETS_API_URL, "/tickets/booking", {
    method: "POST",
    body: input,
  });
}

export interface CheckoutInput {
  reservationId: string;
  userId: string;
  buyerName: string;
  buyerEmail: string;
  buyerCpfCnpj: string;
  buyerPhone: string;
  buyerAddress: string;
  buyerAddressNumber: string;
  buyerPostalCode: string;
  buyerProvince: string;
}

/** Retorna 202 sem corpo útil — o pedido nasce de forma assíncrona, acompanhe via listMyOrders(). */
export function checkout(input: CheckoutInput): Promise<ApiResult<void>> {
  return request<void>(TICKETS_API_URL, "/tickets/checkout", {
    method: "POST",
    body: input,
  });
}
