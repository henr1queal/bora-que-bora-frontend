"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { listOrderTickets } from "@/lib/api/core-client";
import { TicketRow } from "@/components/ticket-row";
import type { TicketOutput } from "@/lib/types";

export function OrderTicketsList({ orderId }: { orderId: string }) {
  const [tickets, setTickets] = useState<TicketOutput[] | null>(null);

  function load() {
    listOrderTickets(orderId).then((result) => {
      if (result.ok) setTickets(result.data);
    });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  if (tickets === null) {
    return <Loader2 className="size-4 animate-spin text-muted-foreground" />;
  }

  if (tickets.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Os ingressos aparecem aqui assim que o pagamento é confirmado.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {tickets.map((ticket) => (
        <TicketRow
          key={ticket.id}
          ticket={ticket}
          label={`Ingresso ${ticket.sequenceInOrder} de ${tickets.length}`}
          onTransferInitiated={load}
        />
      ))}
    </div>
  );
}
