"use client";

import type { EventOutput, Page } from "./types";

/**
 * Cache em memória (dura enquanto a aba estiver aberta) das buscas do catálogo já feitas — mesma
 * combinação de página/estado/texto não bate no servidor de novo. Não é persistido de propósito:
 * é só pra evitar refetch repetido dentro da mesma sessão de navegação, não uma cache de longo prazo.
 */
const cache = new Map<string, Page<EventOutput>>();

export function searchCacheKey(page: number, state: string, q: string): string {
  return `${page}|${state}|${q.trim().toLowerCase()}`;
}

export function getCachedSearch(key: string): Page<EventOutput> | undefined {
  return cache.get(key);
}

export function setCachedSearch(key: string, data: Page<EventOutput>): void {
  cache.set(key, data);
}
