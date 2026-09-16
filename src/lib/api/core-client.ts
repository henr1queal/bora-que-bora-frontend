"use client";

import { refreshAuth, request } from "./browser-http";
import type { ApiResult } from "./result";
import type {
  AgeRating,
  BatchOutput,
  BrazilianState,
  CompanyOutput,
  CouponOutput,
  CouponValidationOutput,
  DiscountType,
  DoorControlTicketOutput,
  EventOutput,
  EventStaffOutput,
  EventStatsOutput,
  EventStatus,
  MyCompanyMembershipOutput,
  MyDoorControlEventOutput,
  OrderOutput,
  Page,
  PlatformStatsOutput,
  TicketCheckinHistoryOutput,
  TicketLookupOutput,
  TicketOutput,
  TicketTransferDetailsOutput,
  TicketTransferOutput,
  ReferrerOutput,
  TicketTypeOutput,
  UserAdminOutput,
  WalletVerificationOutput,
} from "../types";

export interface UserOutput {
  userId: string;
  name: string;
  email: string;
  companyId: string | null;
  role: "USER" | "ROOT";
  cpfCnpj: string | null;
  phone: string | null;
  address: string | null;
  addressNumber: string | null;
  postalCode: string | null;
  province: string | null;
}

export interface BuyerProfileInput {
  cpfCnpj: string;
  phone: string;
  address: string;
  addressNumber: string;
  postalCode: string;
  province: string;
}

// ---------- Auth ----------
// Tokens vivem em cookies HttpOnly — não passam pelo corpo da resposta nem ficam acessíveis ao JS.

export function register(name: string, email: string, password: string): Promise<ApiResult<UserOutput>> {
  return request<UserOutput>("/auth/register", { method: "POST", body: { name, email, password } });
}

export function login(email: string, password: string): Promise<ApiResult<UserOutput>> {
  return request<UserOutput>("/auth/login", { method: "POST", body: { email, password } });
}

export function forgotPassword(email: string): Promise<ApiResult<void>> {
  return request<void>("/auth/forgot-password", { method: "POST", body: { email } });
}

export function resetPassword(token: string, newPassword: string): Promise<ApiResult<void>> {
  return request<void>("/auth/reset-password", { method: "POST", body: { token, newPassword } });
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

/**
 * "Quem sou eu" via access token só — nunca rotaciona o refresh token (diferente de
 * refreshSession/refreshAuth, que sempre bate em /auth/refresh). Passa por request() normal, cujo
 * retry-on-401 já cai em refreshAuth() automaticamente se o access token estiver mesmo vencido —
 * então isso só toca no refresh token quando é estritamente necessário. Usado pelo AuthProvider pra
 * hidratar/revalidar: bater sempre em /auth/refresh (como antes) rotacionava o token a cada
 * aba/foco, e como ele é de uso único, duas abas revalidando quase ao mesmo tempo faziam uma delas
 * cair em "sessão expirada" mesmo com sessão válida.
 */
export function getCurrentSession(): Promise<ApiResult<UserOutput>> {
  return request<UserOutput>("/auth/me");
}

export function logout(): Promise<ApiResult<void>> {
  return request<void>("/auth/logout", { method: "POST", retryOn401: false });
}

export function changePassword(currentPassword: string, newPassword: string): Promise<ApiResult<void>> {
  return request<void>("/auth/change-password", { method: "PUT", body: { currentPassword, newPassword } });
}

/** Salva os dados de comprador pra pré-preencher o checkout da próxima vez. */
export function updateBuyerProfile(input: BuyerProfileInput): Promise<ApiResult<UserOutput>> {
  return request<UserOutput>("/auth/buyer-profile", { method: "PUT", body: input });
}

// ---------- Empresa ----------

export interface CompanyFormInput {
  name: string;
  document: string;
  contactEmail: string;
  contactPhone: string;
  about: string;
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

/** Gera uma cobrança de teste (valor pequeno, estornado automaticamente) pra confirmar que o walletId recebe de verdade. */
export function requestWalletVerification(companyId: string): Promise<ApiResult<WalletVerificationOutput>> {
  return request<WalletVerificationOutput>(`/companies/${companyId}/payment-account/test`, { method: "POST" });
}

/** data vem undefined (204) quando nenhum teste de recebimento foi solicitado ainda. */
export function getLatestWalletVerification(companyId: string): Promise<ApiResult<WalletVerificationOutput>> {
  return request<WalletVerificationOutput>(`/companies/${companyId}/payment-account/test`);
}

// ---------- Eventos ----------

export interface EventFormInput {
  name: string;
  description: string;
  state: BrazilianState;
  city: string;
  street: string;
  startsAt: string;
  ageRating: AgeRating;
  refundCutoffHours: number;
  holderNameChangeEnabled: boolean;
  holderNameChangeCutoffHours: number | null;
  endsAt: string | null;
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

export function openEventGates(id: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/events/${id}/gates/open`, { method: "POST" });
}

export function closeEventGates(id: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/events/${id}/gates/close`, { method: "POST" });
}

export function closeEventSales(id: string): Promise<ApiResult<void>> {
  return request<void>(`/events/${id}/close-sales`, { method: "POST" });
}

export function endEvent(id: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/events/${id}/end`, { method: "POST" });
}

// ---------- Cupons ----------

export interface CouponInput {
  code: string;
  discountType: DiscountType;
  discountValue: string;
  maxUses: number | null;
  active: boolean;
}

export function listCoupons(eventId: string): Promise<ApiResult<CouponOutput[]>> {
  return request<CouponOutput[]>(`/events/${eventId}/coupons`);
}

export function createCoupon(eventId: string, input: CouponInput): Promise<ApiResult<CouponOutput>> {
  return request<CouponOutput>(`/events/${eventId}/coupons`, { method: "POST", body: input });
}

export function updateCoupon(
  eventId: string,
  couponId: string,
  input: CouponInput
): Promise<ApiResult<CouponOutput>> {
  return request<CouponOutput>(`/events/${eventId}/coupons/${couponId}`, { method: "PATCH", body: input });
}

export function validateCoupon(eventId: string, code: string): Promise<ApiResult<CouponValidationOutput>> {
  return request<CouponValidationOutput>(`/events/${eventId}/coupons/validate?code=${encodeURIComponent(code)}`);
}

// ---------- Divulgadores ----------

export interface ReferrerInput {
  name: string;
  email: string;
  commissionPercentage: string;
  active: boolean;
}

export function listReferrers(eventId: string): Promise<ApiResult<ReferrerOutput[]>> {
  return request<ReferrerOutput[]>(`/events/${eventId}/referrers`);
}

export function createReferrer(eventId: string, input: ReferrerInput): Promise<ApiResult<ReferrerOutput>> {
  return request<ReferrerOutput>(`/events/${eventId}/referrers`, { method: "POST", body: input });
}

export function updateReferrer(
  eventId: string,
  referrerId: string,
  input: ReferrerInput
): Promise<ApiResult<ReferrerOutput>> {
  return request<ReferrerOutput>(`/events/${eventId}/referrers/${referrerId}`, { method: "PATCH", body: input });
}

export function uploadEventImage(id: string, file: File): Promise<ApiResult<EventOutput>> {
  const body = new FormData();
  body.append("file", file);
  return request<EventOutput>(`/events/${id}/image`, { method: "POST", body });
}

export function listEventOrders(eventId: string, page = 0, size = 20): Promise<ApiResult<Page<OrderOutput>>> {
  return request<Page<OrderOutput>>(`/events/${eventId}/orders?page=${page}&size=${size}`);
}

export function getEventStats(eventId: string): Promise<ApiResult<EventStatsOutput>> {
  return request<EventStatsOutput>(`/events/${eventId}/stats`);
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

/** Ingressos recebidos por transferência de outra conta — não pertencem a nenhum pedido meu. */
export function listReceivedTickets(): Promise<ApiResult<TicketOutput[]>> {
  return request<TicketOutput[]>("/tickets/me/received");
}

export function initiateTicketTransfer(
  ticketId: string,
  recipientEmail: string
): Promise<ApiResult<TicketTransferOutput>> {
  return request<TicketTransferOutput>(`/tickets/${ticketId}/transfer`, { method: "POST", body: { recipientEmail } });
}

export function getTicketTransferDetails(token: string): Promise<ApiResult<TicketTransferDetailsOutput>> {
  return request<TicketTransferDetailsOutput>(`/ticket-transfers/${token}`);
}

export function acceptTicketTransfer(token: string): Promise<ApiResult<void>> {
  return request<void>(`/ticket-transfers/${token}/accept`, { method: "POST" });
}

export function cancelTicketTransfer(token: string): Promise<ApiResult<void>> {
  return request<void>(`/ticket-transfers/${token}/cancel`, { method: "POST" });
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

// ---------- Portaria / equipe do evento ----------

/** Timeout curto de propósito — a portaria nunca pode ficar esperando pra sempre (ver browser-http.ts). */
const PORTARIA_TIMEOUT_MS = 8000;

/** Só consulta, nunca valida — primeira etapa do fluxo de check-in (escanear → mostrar → confirmar). */
export function lookupTicketByCode(code: string): Promise<ApiResult<TicketLookupOutput>> {
  return request<TicketLookupOutput>(`/tickets/by-code/${encodeURIComponent(code)}`, {
    timeoutMs: PORTARIA_TIMEOUT_MS,
  });
}

export function checkinTicket(code: string): Promise<ApiResult<void>> {
  return request<void>("/tickets/checkin", { method: "POST", body: { code }, timeoutMs: PORTARIA_TIMEOUT_MS });
}

export function listEventStaff(eventId: string): Promise<ApiResult<EventStaffOutput[]>> {
  return request<EventStaffOutput[]>(`/events/${eventId}/staff`);
}

export function assignEventStaff(eventId: string, email: string): Promise<ApiResult<EventStaffOutput>> {
  return request<EventStaffOutput>(`/events/${eventId}/staff`, { method: "POST", body: { email } });
}

export function removeEventStaff(eventId: string, assignmentId: string): Promise<ApiResult<void>> {
  return request<void>(`/events/${eventId}/staff/${assignmentId}`, { method: "DELETE" });
}

export function listMyCompanyMemberships(): Promise<ApiResult<MyCompanyMembershipOutput[]>> {
  return request<MyCompanyMembershipOutput[]>("/company-memberships/me");
}

export function listMyDoorControlEvents(): Promise<ApiResult<MyDoorControlEventOutput[]>> {
  return request<MyDoorControlEventOutput[]>("/events/me/door-control-events");
}

export function listDoorControlTickets(
  eventId: string,
  query?: string
): Promise<ApiResult<DoorControlTicketOutput[]>> {
  const qs = query ? `?q=${encodeURIComponent(query)}` : "";
  return request<DoorControlTicketOutput[]>(`/events/${eventId}/door-control${qs}`);
}

export function listCheckinHistory(
  eventId: string,
  query?: string
): Promise<ApiResult<TicketCheckinHistoryOutput[]>> {
  const qs = query ? `?q=${encodeURIComponent(query)}` : "";
  return request<TicketCheckinHistoryOutput[]>(`/events/${eventId}/checkin-history${qs}`);
}

// ---------- Admin (ROOT) ----------

export function listPendingEvents(page = 0, size = 20): Promise<ApiResult<Page<EventOutput>>> {
  return request<Page<EventOutput>>(`/admin/events/pending?page=${page}&size=${size}`);
}

export function searchEventsAdmin(
  status?: EventStatus,
  query?: string,
  page = 0,
  size = 20
): Promise<ApiResult<Page<EventOutput>>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) params.set("status", status);
  if (query) params.set("query", query);
  return request<Page<EventOutput>>(`/admin/events?${params.toString()}`);
}

export function approveEvent(id: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/admin/events/${id}/approve`, { method: "POST" });
}

export function rejectEvent(id: string, reason: string): Promise<ApiResult<EventOutput>> {
  return request<EventOutput>(`/admin/events/${id}/reject`, { method: "POST", body: { reason } });
}

export function listUsersAdmin(query?: string, page = 0, size = 20): Promise<ApiResult<Page<UserAdminOutput>>> {
  const qs = query ? `&query=${encodeURIComponent(query)}` : "";
  return request<Page<UserAdminOutput>>(`/admin/users?page=${page}&size=${size}${qs}`);
}

export function banUser(id: string): Promise<ApiResult<void>> {
  return request<void>(`/admin/users/${id}/ban`, { method: "POST" });
}

export function getPlatformStats(): Promise<ApiResult<PlatformStatsOutput>> {
  return request<PlatformStatsOutput>("/admin/platform-stats");
}

export function unbanUser(id: string): Promise<ApiResult<void>> {
  return request<void>(`/admin/users/${id}/unban`, { method: "POST" });
}

export type { EventStatus };
