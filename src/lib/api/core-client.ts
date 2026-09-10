"use client";

import { refreshAuth, request } from "./browser-http";
import type { ApiResult } from "./result";
import type {
  BatchOutput,
  BrazilianState,
  CompanyMemberOutput,
  CompanyOutput,
  EventOutput,
  EventStatus,
  OrderOutput,
  Page,
  TicketOutput,
  TicketTypeOutput,
} from "../types";

export interface UserOutput {
  userId: string;
  name: string;
  email: string;
  companyId: string | null;
}

// ---------- Auth ----------
// Tokens vivem em cookies HttpOnly — não passam pelo corpo da resposta nem ficam acessíveis ao JS.

export function register(name: string, email: string, password: string): Promise<ApiResult<UserOutput>> {
  return request<UserOutput>("/auth/register", { method: "POST", body: { name, email, password } });
}

export function login(email: string, password: string): Promise<ApiResult<UserOutput>> {
  return request<UserOutput>("/auth/login", { method: "POST", body: { email, password } });
}

/**
 * Também funciona como "quem sou eu": se o cookie de refresh for válido, restaura a sessão.
 * Passa por refreshAuth (não por request) de propósito — compartilha a mesma renovação em voo
 * usada pelo retry automático de 401, essencial pro AuthProvider não disparar um refresh duplicado
 * quando o React StrictMode roda o efeito de hidratação duas vezes em dev.
 */
export function refreshSession(): Promise<ApiResult<UserOutput>> {
  return refreshAuth<UserOutput>();
}

export function logout(): Promise<ApiResult<void>> {
  return request<void>("/auth/logout", { method: "POST", retryOn401: false });
}

export function changePassword(currentPassword: string, newPassword: string): Promise<ApiResult<void>> {
  return request<void>("/auth/change-password", { method: "PUT", body: { currentPassword, newPassword } });
}

// ---------- Empresa ----------

export interface CompanyFormInput {
  name: string;
  document: string;
  contactEmail: string;
  contactPhone: string;
}

export function getCompany(id: string): Promise<ApiResult<CompanyOutput>> {
  return request<CompanyOutput>(`/companies/${id}`);
}

export function createCompany(input: CompanyFormInput): Promise<ApiResult<CompanyOutput>> {
  return request<CompanyOutput>("/companies", { method: "POST", body: input });
}

export function updateCompany(id: string, input: CompanyFormInput): Promise<ApiResult<CompanyOutput>> {
  return request<CompanyOutput>(`/companies/${id}`, { method: "PUT", body: input });
}

export function linkPaymentAccount(companyId: string, walletId: string): Promise<ApiResult<CompanyOutput>> {
  return request<CompanyOutput>(`/companies/${companyId}/payment-account`, {
    method: "POST",
    body: { walletId },
  });
}

// ---------- Eventos ----------

export interface EventFormInput {
  name: string;
  description: string;
  state: BrazilianState;
  city: string;
  street: string;
  startsAt: string;
}

export function getEventAuthed(id: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/events/${id}`);
}

export function listCompanyEvents(companyId: string, page = 0, size = 50): Promise<ApiResult<Page<EventOutput>>> {
  return request<Page<EventOutput>>(`/events?companyId=${companyId}&page=${page}&size=${size}`);
}

export function createEvent(input: EventFormInput): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>("/events", { method: "POST", body: input });
}

export function updateEvent(id: string, input: EventFormInput): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/events/${id}`, { method: "PUT", body: input });
}

export function publishEvent(id: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/events/${id}/publish`, { method: "POST" });
}

export function cancelEvent(id: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/events/${id}/cancel`, { method: "POST" });
}

export function uploadEventImage(id: string, file: File): Promise<ApiResult<EventOutput>> {
  const body = new FormData();
  body.append("file", file);
  return request<EventOutput>(`/events/${id}/image`, { method: "POST", body });
}

export function listEventOrders(eventId: string, page = 0, size = 20): Promise<ApiResult<Page<OrderOutput>>> {
  return request<Page<OrderOutput>>(`/events/${eventId}/orders?page=${page}&size=${size}`);
}

// ---------- Tipos de ingresso ----------

export function listTicketTypesAuthed(eventId: string): Promise<ApiResult<TicketTypeOutput[]>> {
  return request<TicketTypeOutput[]>(`/events/${eventId}/ticket-types`);
}

export function createTicketType(
  eventId: string,
  input: { name: string; displayOrder: number }
): Promise<ApiResult<TicketTypeOutput>> {
  return request<TicketTypeOutput>(`/events/${eventId}/ticket-types`, { method: "POST", body: input });
}

export function updateTicketType(
  id: string,
  input: { name: string; displayOrder: number }
): Promise<ApiResult<TicketTypeOutput>> {
  return request<TicketTypeOutput>(`/ticket-types/${id}`, { method: "PUT", body: input });
}

// ---------- Lotes ----------

export interface BatchFormInput {
  name: string;
  sequence: number;
  price: number;
  quantityTotal: number;
  startsAt?: string | null;
  endsAt?: string | null;
}

export function listBatchesAuthed(ticketTypeId: string): Promise<ApiResult<BatchOutput[]>> {
  return request<BatchOutput[]>(`/ticket-types/${ticketTypeId}/batches`);
}

export function createBatch(ticketTypeId: string, input: BatchFormInput): Promise<ApiResult<BatchOutput>> {
  return request<BatchOutput>(`/ticket-types/${ticketTypeId}/batches`, { method: "POST", body: input });
}

export function updateBatch(id: string, input: BatchFormInput): Promise<ApiResult<BatchOutput>> {
  return request<BatchOutput>(`/batches/${id}`, { method: "PUT", body: input });
}

export function activateNextBatch(ticketTypeId: string): Promise<ApiResult<BatchOutput>> {
  return request<BatchOutput>(`/ticket-types/${ticketTypeId}/batches/activate-next`, { method: "POST" });
}

// ---------- Pedidos ----------

export function listMyOrders(page = 0, size = 20): Promise<ApiResult<Page<OrderOutput>>> {
  return request<Page<OrderOutput>>(`/orders/me?page=${page}&size=${size}`);
}

export function requestRefund(orderId: string): Promise<ApiResult<void>> {
  return request<void>(`/orders/${orderId}/refund-request`, { method: "POST" });
}

export function listOrderTickets(orderId: string): Promise<ApiResult<TicketOutput[]>> {
  return request<TicketOutput[]>(`/orders/${orderId}/tickets`);
}

/**
 * Link direto (não passa por fetch) — o cookie HttpOnly de sessão vai junto na navegação normal do
 * navegador mesmo entre portas diferentes, já que é SameSite=Lax e isso é uma navegação de topo.
 */
export function getTicketPdfUrl(ticketId: string): string {
  const CORE_API_URL = process.env.NEXT_PUBLIC_CORE_API_URL;
  if (!CORE_API_URL) {
    throw new Error("Variável de ambiente NEXT_PUBLIC_CORE_API_URL não configurada (.env.local).");
  }
  return `${CORE_API_URL}/tickets/${ticketId}/pdf`;
}

// ---------- Portaria / equipe ----------

export function checkinTicket(code: string): Promise<ApiResult<void>> {
  return request<void>("/tickets/checkin", { method: "POST", body: { code } });
}

export function listCompanyMembers(companyId: string): Promise<ApiResult<CompanyMemberOutput[]>> {
  return request<CompanyMemberOutput[]>(`/companies/${companyId}/members`);
}

export function inviteCompanyMember(companyId: string, email: string): Promise<ApiResult<CompanyMemberOutput>> {
  return request<CompanyMemberOutput>(`/companies/${companyId}/members`, { method: "POST", body: { email } });
}

export function removeCompanyMember(companyId: string, memberId: string): Promise<ApiResult<void>> {
  return request<void>(`/companies/${companyId}/members/${memberId}`, { method: "DELETE" });
}

export type { EventStatus };
