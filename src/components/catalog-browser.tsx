"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Search, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { EventCard } from "@/components/event-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchPublicEvents } from "@/lib/api/public-client";
import { getCachedSearch, searchCacheKey, setCachedSearch } from "@/lib/search-cache";
import { BRAZILIAN_STATES, BRAZILIAN_STATE_NAMES } from "@/lib/types";
import type { BrazilianState, EventOutput, Page } from "@/lib/types";

function parseState(value: string): BrazilianState | undefined {
  return (BRAZILIAN_STATES as readonly string[]).includes(value) ? (value as BrazilianState) : undefined;
}

const ALL_STATES = "all";
// Digitar não dispara busca a cada tecla — espera essa pausa antes de bater no servidor. Se a
// combinação já tiver sido buscada antes na mesma aba, nem espera: sai da cache na hora.
const SEARCH_DEBOUNCE_MS = 500;

export function CatalogBrowser({
  initialResult,
  initialState,
  initialQuery,
  initialPage,
}: {
  initialResult: Page<EventOutput>;
  initialState: string;
  initialQuery: string;
  initialPage: number;
}) {
  const [stateFilter, setStateFilter] = useState(initialState);
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [committedQuery, setCommittedQuery] = useState(initialQuery);
  const [page, setPage] = useState(initialPage);
  const [result, setResult] = useState(initialResult);
  const [isLoading, setIsLoading] = useState(false);

  const isFirstRun = useRef(true);
  const requestId = useRef(0);

  // semeia a cache com o resultado que já veio do servidor (SSR) — repetir esses mesmos filtros
  // no client vira cache hit direto, sem round-trip nenhum.
  useEffect(() => {
    setCachedSearch(searchCacheKey(initialPage, initialState, initialQuery), initialResult);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // digitar reinicia o delay a cada tecla — só "comita" a busca depois de parar de digitar.
  useEffect(() => {
    const timeout = setTimeout(() => setCommittedQuery(queryInput), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [queryInput]);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    const key = searchCacheKey(page, stateFilter, committedQuery);
    const cached = getCachedSearch(key);
    if (cached) {
      setResult(cached);
      updateAddressBar(page, stateFilter, committedQuery);
      return;
    }

    const thisRequest = ++requestId.current;
    setIsLoading(true);
    fetchPublicEvents({
      page,
      state: parseState(stateFilter),
      q: committedQuery || undefined,
    })
      .then((data) => {
        if (thisRequest !== requestId.current) return; // resposta obsoleta — o filtro já mudou de novo
        setCachedSearch(key, data);
        setResult(data);
        updateAddressBar(page, stateFilter, committedQuery);
      })
      .catch(() => {
        if (thisRequest === requestId.current) toast.error("Não foi possível buscar eventos agora.");
      })
      .finally(() => {
        if (thisRequest === requestId.current) setIsLoading(false);
      });
  }, [page, stateFilter, committedQuery]);

  function handleQueryChange(value: string) {
    setQueryInput(value);
    setPage(0);
  }

  function handleStateChange(value: string) {
    setStateFilter(value === ALL_STATES ? "" : value);
    setPage(0);
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar eventos por nome..."
            className="pl-9"
            value={queryInput}
            onChange={(e) => handleQueryChange(e.target.value)}
          />
        </div>
        <Select value={stateFilter || ALL_STATES} onValueChange={handleStateChange}>
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue placeholder="Todos os estados" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_STATES}>Todos os estados</SelectItem>
            {BRAZILIAN_STATES.map((uf) => (
              <SelectItem key={uf} value={uf}>
                {uf} — {BRAZILIAN_STATE_NAMES[uf]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="relative">
        {isLoading && (
          <div className="absolute right-0 -top-9 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" />
            Buscando...
          </div>
        )}

        {result.content.length === 0 ? (
          <div className="rounded-xl border border-dashed py-24 text-center text-muted-foreground">
            {stateFilter || committedQuery
              ? "Nenhum evento encontrado com esses filtros."
              : "Nenhum evento publicado no momento. Volte em breve!"}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.content.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>

      {result.totalPages > 1 && (
        <nav aria-label="Paginação" className="flex items-center justify-center gap-3 py-8">
          <Button
            variant="outline"
            size="sm"
            disabled={result.number === 0}
            onClick={() => setPage(result.number - 1)}
          >
            <ChevronLeft className="size-4" />
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {result.number + 1} de {result.totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={result.last} onClick={() => setPage(result.number + 1)}>
            Próxima
            <ChevronRight className="size-4" />
          </Button>
        </nav>
      )}
    </div>
  );
}

function updateAddressBar(page: number, state: string, q: string) {
  const params = new URLSearchParams();
  if (state && state !== ALL_STATES) params.set("state", state);
  if (q) params.set("q", q);
  if (page > 0) params.set("page", String(page));
  const query = params.toString();
  // Atualiza só a URL visível (compartilhável), sem passar pelo router do Next — isso evitaria a
  // cache client-side, forçando uma nova ida ao servidor a cada filtro.
  window.history.replaceState(null, "", query ? `/?${query}` : "/");
}
