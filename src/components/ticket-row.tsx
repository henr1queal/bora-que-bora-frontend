"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { TransferTicketDialog } from "@/components/transfer-ticket-dialog";
import { getTicketPdfUrl, refreshSession } from "@/lib/api/core-client";
import { formatDateTime } from "@/lib/format";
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
  TRANSFERRED: "Transferido",
};

/**
 * Linha de ingresso reutilizada em "Meus pedidos" e "Ingressos recebidos" — as ações (Transferir,
 * PDF) só aparecem quando `ticket.mine` (já resolvido pelo backend) confirma que o usuário logado é
 * o titular ATUAL, nunca por status sozinho. Sem isso, o comprador original via ação num ingresso
 * já repassado pra outra conta (e o backend corretamente recusava, mas a tela nunca devia oferecer).
 */
export function TicketRow({
  ticket,
  label,
  onTransferInitiated,
}: {
  ticket: TicketOutput;
  label: string;
  onTransferInitiated: () => void;
}) {
  const canManage = ticket.status === "VALID" && ticket.mine;

  return (
    <div className="rounded-lg border px-3 py-2 text-sm">
      <div className="flex items-center justify-between">
        <span>
          {label}
          {ticket.holderName && ` — ${ticket.holderName}`}
        </span>
        <div className="flex items-center gap-2">
          <Badge variant={ticket.status === "VALID" ? "default" : "secondary"}>
            {STATUS_LABEL[ticket.status]}
          </Badge>
          {canManage && <TransferTicketDialog ticketId={ticket.id} onInitiated={onTransferInitiated} />}
          {canManage && (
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
      {ticket.status === "TRANSFERRED" && (
        <p className="mt-1 text-xs text-muted-foreground">
          Transferido{ticket.transferredAt && ` em ${formatDateTime(ticket.transferredAt)}`} para{" "}
          {ticket.holderName ?? "outra conta"}.
        </p>
      )}
    </div>
  );
}
