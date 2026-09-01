"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, SkipForward } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { activateNextBatch, listBatchesAuthed } from "@/lib/api/core-client";
import { revalidateTagClient } from "@/lib/revalidate-client";
import { CreateBatchForm } from "@/components/producer/create-batch-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatBatchStatus, formatCurrencyBRL, formatDateLong } from "@/lib/format";
import type { BatchOutput, BatchStatus, TicketTypeOutput } from "@/lib/types";

const BATCH_STATUS_VARIANT: Record<BatchStatus, "default" | "secondary" | "outline" | "destructive"> = {
  SCHEDULED: "outline",
  ACTIVE: "default",
  SOLD_OUT: "destructive",
  CLOSED: "secondary",
};

export function TicketTypeManager({
  ticketType,
  disabled,
}: {
  ticketType: TicketTypeOutput;
  disabled?: boolean;
}) {
  const { session } = useAuth();
  const [batches, setBatches] = useState<BatchOutput[] | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [confirmActivateOpen, setConfirmActivateOpen] = useState(false);

  const loadBatches = useCallback(async () => {
    if (!session) return;
    const result = await listBatchesAuthed(ticketType.id);
    if (result.ok) setBatches(result.data);
  }, [session, ticketType.id]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  async function handleActivateNext() {
    if (!session) return;
    setIsActivating(true);
    const result = await activateNextBatch(ticketType.id);
    setIsActivating(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setConfirmActivateOpen(false);
    revalidateTagClient(`batches:${ticketType.id}`);
    toast.success("Próximo lote ativado.");
    loadBatches();
  }

  const hasScheduledBatch = batches?.some((b) => b.status === "SCHEDULED") ?? false;
  const hasActiveBatch = batches?.some((b) => b.status === "ACTIVE") ?? false;
  const nextSequence = batches && batches.length > 0 ? Math.max(...batches.map((b) => b.sequence)) + 1 : 1;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{ticketType.name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {batches === null ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        ) : (
          <>
            {batches.length > 0 && (
              <div className="space-y-2">
                {batches
                  .slice()
                  .sort((a, b) => a.sequence - b.sequence)
                  .map((batch) => (
                    <div
                      key={batch.id}
                      className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                    >
                      <div>
                        <p className="font-medium">
                          {batch.name} · {formatCurrencyBRL(batch.price)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {batch.quantityAvailable}/{batch.quantityTotal} disponíveis
                          {batch.startsAt && ` · a partir de ${formatDateLong(batch.startsAt)}`}
                        </p>
                      </div>
                      <Badge variant={BATCH_STATUS_VARIANT[batch.status]}>
                        {formatBatchStatus(batch.status)}
                      </Badge>
                    </div>
                  ))}
              </div>
            )}

            {hasActiveBatch && hasScheduledBatch && (
              <Dialog open={confirmActivateOpen} onOpenChange={setConfirmActivateOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="gap-1.5">
                    <SkipForward className="size-4" />
                    Encerrar lote atual e ativar o próximo
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Encerrar o lote atual agora?</DialogTitle>
                    <DialogDescription>
                      O lote ativo fecha imediatamente (mesmo que ainda tenha ingressos disponíveis) e o
                      próximo lote programado assume o preço/estoque em vigor. Essa ação não pode ser
                      desfeita pelo painel.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="destructive" onClick={handleActivateNext} disabled={isActivating}>
                      {isActivating ? "Ativando..." : "Sim, encerrar e ativar o próximo"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}

            <div className="border-t pt-4">
              <CreateBatchForm
                ticketTypeId={ticketType.id}
                nextSequence={nextSequence}
                onCreated={loadBatches}
                disabled={disabled}
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
