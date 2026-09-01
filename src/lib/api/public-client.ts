"use client";

import type { BrazilianState, EventOutput, Page } from "../types";

const CORE_API_URL = process.env.NEXT_PUBLIC_CORE_API_URL;
if (!CORE_API_URL) {
  throw new Error("Variável de ambiente NEXT_PUBLIC_CORE_API_URL não configurada (.env.local).");
}

export interface PublicEventsQuery {
  page: number;
  state?: BrazilianState;
  q?: string;
}

/** GET /events é público — sem cookie, sem retry de 401 (nunca acontece aqui). */
export async function fetchPublicEvents(query: PublicEventsQuery): Promise<Page<EventOutput>> {
  const params = new URLSearchParams({ page: String(query.page), size: "20" });
  if (query.state) params.set("state", query.state);
  if (query.q) params.set("q", query.q);

  const res = await fetch(`${CORE_API_URL}/events?${params.toString()}`);
  if (!res.ok) throw new Error(`Erro ao buscar eventos (HTTP ${res.status}).`);
  return res.json();
}
