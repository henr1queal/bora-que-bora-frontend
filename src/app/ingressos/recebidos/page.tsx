"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { getTicketPdfUrl, listReceivedTickets, refreshSession } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import type { TicketOutput } from "@/lib/types";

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
  TRANSFERRED: "Transferido",
};

export default function ReceivedTicketsPage() {
  const session = useRequireSession();
  const [tickets, setTickets] = useState<TicketOutput[] | null>(null);

  useEffect(() => {
    if (!session) return;
    listReceivedTickets().then((result) => {
      if (result.ok) setTickets(result.data);
    });
  }, [session]);

  if (!session) return <AuthRedirecting />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-2 text-2xl font-bold tracking-tight">Ingressos recebidos</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Ingressos que outra pessoa transferiu pra sua conta — não aparecem em &quot;Meus pedidos&quot;
        porque você não foi quem comprou.
      </p>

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
            <div key={ticket.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <div>
                <p className="font-medium">{ticket.holderName ?? "Você"}</p>
                <p className="text-xs text-muted-foreground">
                  Ingresso {ticket.sequenceInOrder}
                  {ticket.usedAt && ` · validado em ${formatDateTime(ticket.usedAt)}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={ticket.status === "VALID" ? "default" : "secondary"}>
                  {STATUS_LABEL[ticket.status]}
                </Badge>
                {ticket.status === "VALID" && (
                  <button
                    type="button"
                    onClick={() => openTicketPdf(ticket.id)}
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Download className="size-3.5" />
                    PDF
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
