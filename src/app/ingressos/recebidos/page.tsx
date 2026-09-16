"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { listReceivedTickets } from "@/lib/api/core-client";
import { TicketRow } from "@/components/ticket-row";
import type { TicketOutput } from "@/lib/types";

export default function ReceivedTicketsPage() {
  const session = useRequireSession();
  const [tickets, setTickets] = useState<TicketOutput[] | null>(null);

  function load() {
    listReceivedTickets().then((result) => {
      if (result.ok) setTickets(result.data);
    });
  }

  useEffect(() => {
    if (!session) return;
    load();
  }, [session]);

  if (!session) return <AuthRedirecting />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Ingressos recebidos</h1>

      {tickets === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center text-muted-foreground">
          Você ainda não recebeu nenhum ingresso transferido.
        </div>
      ) : (
        <div className="space-y-2">
          {tickets.map((ticket) => (
            <TicketRow
              key={ticket.id}
              ticket={ticket}
              label={`Ingresso ${ticket.sequenceInOrder}`}
              onTransferInitiated={load}
            />
          ))}
        </div>
      )}
    </div>
  );
}
