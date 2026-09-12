import "server-only";
import { cookies } from "next/headers";
import { request, type ApiResult } from "./http";
import { requireEnv } from "../env";
import type { BookingOutput } from "../types";

const TICKETS_API_URL = requireEnv("TICKETS_API_URL");

/** tickets-api valida o mesmo JWT do core-api — repassamos o accessToken do cookie como Bearer. */
async function authHeaders(): Promise<Record<string, string>> {
  const token = (await cookies()).get("accessToken")?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function bookTickets(input: {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
}): Promise<ApiResult<BookingOutput>> {
  return request<BookingOutput>(TICKETS_API_URL, "/tickets/booking", {
    method: "POST",
    body: input,
    headers: await authHeaders(),
  });
}

export interface CheckoutInput {
  reservationId: string;
  buyerName: string;
  buyerEmail: string;
  buyerCpfCnpj: string;
  buyerPhone: string;
  buyerAddress: string;
  buyerAddressNumber: string;
  buyerPostalCode: string;
  buyerProvince: string;
  holderNames: string[];
}

/** Retorna 202 sem corpo útil — o pedido nasce de forma assíncrona, acompanhe via listMyOrders(). */
export async function checkout(input: CheckoutInput): Promise<ApiResult<void>> {
  return request<void>(TICKETS_API_URL, "/tickets/checkout", {
    method: "POST",
    body: input,
    headers: await authHeaders(),
  });
}
