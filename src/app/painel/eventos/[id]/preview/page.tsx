"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { NotFoundState } from "@/components/not-found-state";
import { EventPublicContent } from "@/components/event-public-content";
import { getCompany, getEventAuthed, listBatchesAuthed, listTicketTypesAuthed } from "@/lib/api/core-client";
import type { BatchOutput, CompanyOutput, EventOutput, TicketTypeOutput } from "@/lib/types";

interface TicketTypeWithBatches {
  ticketType: TicketTypeOutput;
  batches: BatchOutput[];
}

/**
 * Preview autenticado da página pública do evento, pro produtor conferir como vai ficar antes de
 * publicar. A página pública (`app/eventos/[id]/page.tsx`) nega evento não-PUBLISHED pra qualquer
 * um (busca sem sessão) — esta rota usa as chamadas autenticadas, que já liberam dono/ROOT mesmo
 * em DRAFT (mesma regra de `EventService.getById`).
 */
export default function EventPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useRequireSession();
  const { session: authSession } = useAuth();

  const [event, setEvent] = useState<EventOutput | null>(null);
  const [company, setCompany] = useState<CompanyOutput | null>(null);
  const [ticketTypesWithBatches, setTicketTypesWithBatches] = useState<TicketTypeWithBatches[] | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!authSession) return;
    const eventResult = await getEventAuthed(id);
    if (!eventResult.ok) {
      setLoadError(eventResult.message);
      return;
    }
    if (eventResult.data.companyId !== authSession.companyId && authSession.role !== "ROOT") {
      setNotFound(true);
      return;
    }
    setEvent(eventResult.data);

    const [ticketTypesResult, companyResult] = await Promise.all([
      listTicketTypesAuthed(id),
      getCompany(eventResult.data.companyId),
    ]);
    if (companyResult.ok) setCompany(companyResult.data);
    if (!ticketTypesResult.ok) {
      setTicketTypesWithBatches([]);
      return;
    }
    const withBatches = await Promise.all(
      ticketTypesResult.data.map(async (ticketType) => {
        const batchesResult = await listBatchesAuthed(ticketType.id);
        return { ticketType, batches: batchesResult.ok ? batchesResult.data : [] };
      })
    );
    setTicketTypesWithBatches(withBatches);
  }, [authSession, id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!session) return <AuthRedirecting />;

  if (notFound) {
    return <NotFoundState backHref="/painel" backLabel="Voltar pro painel" />;
  }

  if (loadError) {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-destructive">{loadError}</div>;
  }

  if (!event || ticketTypesWithBatches === null) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
        <span>RASCUNHO — só você está vendo esta página, ela ainda não foi publicada.</span>
        <Link href={`/painel/eventos/${id}`} className="flex shrink-0 items-center gap-1 underline">
          <ArrowLeft className="size-3.5" />
          Voltar pra edição
        </Link>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <EventPublicContent
          event={event}
          company={company}
          ticketTypesWithBatches={ticketTypesWithBatches}
          disablePurchase
        />
      </div>
    </div>
  );
}
