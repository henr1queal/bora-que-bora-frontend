import "server-only";
import { cookies } from "next/headers";
import { request, type ApiResult, type RequestOptions } from "./http";
import { refreshAccessTokenServerSide } from "./server-auth-refresh";
import { requireEnv } from "../env";
import type { BookingOutput } from "../types";

const TICKETS_API_URL = requireEnv("TICKETS_API_URL");

/** tickets-api valida o mesmo JWT do core-api — repassamos o accessToken do cookie como Bearer. */
async function authHeaders(): Promise<Record<string, string>> {
  const token = (await cookies()).get("accessToken")?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Diferente do client-side (browser-http.ts), este caminho (Server Action) não tinha NENHUM retry
 * em 401 — se o access token expirasse silenciosamente (aba parada por um bom tempo, sem nenhuma
 * requisição pra disparar uma renovação), o primeiro clique em "Reservar"/"Finalizar compra" falhava
 * na hora com "Sessão expirada", mesmo com o refresh token (mais longo) ainda válido. Agora tenta
 * renovar uma vez e repete a chamada original antes de desistir.
 */
async function requestWithRefresh<T>(path: string, opts: RequestOptions): Promise<ApiResult<T>> {
  const first = await request<T>(TICKETS_API_URL, path, { ...opts, headers: await authHeaders() });
  if (first.ok || first.status !== 401) return first;

  const refreshed = await refreshAccessTokenServerSide();
  if (!refreshed) return first;

  return request<T>(TICKETS_API_URL, path, { ...opts, headers: await authHeaders() });
}

export async function bookTickets(input: {
  eventId: string;
  ticketTypeId: string;
  quantity: number;
}): Promise<ApiResult<BookingOutput>> {
  return requestWithRefresh<BookingOutput>("/tickets/booking", { method: "POST", body: input });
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
  couponCode?: string;
  referrerCode?: string;
}

/** Retorna 202 sem corpo útil — o pedido nasce de forma assíncrona, acompanhe via listMyOrders(). */
export async function checkout(input: CheckoutInput): Promise<ApiResult<void>> {
  return requestWithRefresh<void>("/tickets/checkout", { method: "POST", body: input });
}
