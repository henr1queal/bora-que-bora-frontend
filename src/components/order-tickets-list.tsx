"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { getTicketPdfUrl, listOrderTickets } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import type { TicketOutput } from "@/lib/types";

const STATUS_LABEL: Record<TicketOutput["status"], string> = {
  VALID: "Válido",
  USED: "Usado",
  CANCELLED: "Cancelado",
};

export function OrderTicketsList({ orderId }: { orderId: string }) {
  const [tickets, setTickets] = useState<TicketOutput[] | null>(null);

  useEffect(() => {
    listOrderTickets(orderId).then((result) => {
      if (result.ok) setTickets(result.data);
    });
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
        <div key={ticket.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
          <span>
            Ingresso {ticket.sequenceInOrder} de {tickets.length}
            {ticket.holderName && ` — ${ticket.holderName}`}
          </span>
          <div className="flex items-center gap-2">
            <Badge variant={ticket.status === "VALID" ? "default" : "secondary"}>
              {STATUS_LABEL[ticket.status]}
            </Badge>
            <a
              href={getTicketPdfUrl(ticket.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <Download className="size-3.5" />
              PDF
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
