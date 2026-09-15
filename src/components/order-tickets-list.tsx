"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getTicketPdfUrl, listOrderTickets, refreshSession } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { EditTicketHolderDialog } from "@/components/edit-ticket-holder-dialog";
import type { TicketOutput } from "@/lib/types";

/**
 * Diferente de bookTickets/checkout (Server Actions com retry embutido), este link abre uma
 * navegação de topo pura (fora do controle de fetch/retry) — se o access token já tiver expirado
 * (aba parada, sem nenhuma requisição recente), a aba nova simplesmente mostra o JSON de erro cru,
 * sem chance de tentar de novo depois. Por isso o clique garante a sessão fresca ANTES de abrir.
 */
async function openTicketPdf(ticketId: string) {
  const result = await refreshSession();
  if (!result.ok) {
    toast.error("Sessão expirada. Faça login novamente.");
    return;
  }
  window.open(getTicketPdfUrl(ticketId), "_blank", "noopener,noreferrer");
}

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

  function handleHolderNameChanged(ticketId: string, holderName: string) {
    setTickets((prev) => prev && prev.map((t) => (t.id === ticketId ? { ...t, holderName } : t)));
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
            {ticket.status === "VALID" && (
              <EditTicketHolderDialog
                ticketId={ticket.id}
                currentHolderName={ticket.holderName ?? ""}
                onChanged={(holderName) => handleHolderNameChanged(ticket.id, holderName)}
              />
            )}
            <button
              type="button"
              onClick={() => openTicketPdf(ticket.id)}
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <Download className="size-3.5" />
              PDF
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
