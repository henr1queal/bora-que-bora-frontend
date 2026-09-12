import "server-only";
import { requestOrThrow } from "./http";
import { requireEnv } from "../env";
import type { BatchOutput, BrazilianState, CompanyOutput, EventOutput, Page, TicketTypeOutput } from "../types";

const CORE_API_URL = requireEnv("CORE_API_URL");

const EVENTS_TAG = "events";
const eventTag = (id: string) => `event:${id}`;
const ticketTypesTag = (eventId: string) => `ticket-types:${eventId}`;
const batchesTag = (ticketTypeId: string) => `batches:${ticketTypeId}`;
const companyTag = (id: string) => `company:${id}`;

// Leituras públicas usadas por Server Components (catálogo, página de evento, sitemap) — cacheáveis
// via ISR. Tudo que precisa de sessão (cookie HttpOnly) mora em lib/api/core-client.ts, chamado
// direto do browser (CORS liberado pro nosso origin no core-api).

export interface ListPublicEventsFilters {
  state?: BrazilianState;
  q?: string;
}

export function listPublicEvents(page = 0, size = 20, filters: ListPublicEventsFilters = {}) {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (filters.state) params.set("state", filters.state);
  if (filters.q) params.set("q", filters.q);

  return requestOrThrow<Page<EventOutput>>(CORE_API_URL, `/events?${params.toString()}`, {
    next: { revalidate: 60, tags: [EVENTS_TAG] },
  });
}

export function getEvent(id: string) {
  return requestOrThrow<EventOutput>(CORE_API_URL, `/events/${id}`, {
    next: { revalidate: 60, tags: [eventTag(id)] },
  });
}

export function listTicketTypes(eventId: string) {
  return requestOrThrow<TicketTypeOutput[]>(CORE_API_URL, `/events/${eventId}/ticket-types`, {
    next: { revalidate: 30, tags: [ticketTypesTag(eventId)] },
  });
}

export function listBatches(ticketTypeId: string) {
  // Estoque é o dado mais sensível a ficar "dessincronizado" (ex: comprou o último ingresso numa
  // aba, outra aba anônima ainda mostra disponível) — janela de revalidação bem menor que o resto.
  return requestOrThrow<BatchOutput[]>(CORE_API_URL, `/ticket-types/${ticketTypeId}/batches`, {
    next: { revalidate: 5, tags: [batchesTag(ticketTypeId)] },
  });
}

export function getCompany(id: string) {
  return requestOrThrow<CompanyOutput>(CORE_API_URL, `/companies/${id}`, {
    next: { revalidate: 300, tags: [companyTag(id)] },
  });
}
