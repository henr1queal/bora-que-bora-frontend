"use client";

import { useRef, useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { initiateTicketTransfer } from "@/lib/api/core-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const schema = z.object({
  recipientEmail: z.string().min(1, "Informe o e-mail de quem vai receber.").email("E-mail inválido."),
});

type FormValues = z.infer<typeof schema>;

/**
 * Substitui a antiga edição de texto livre do titular — repassar um ingresso agora exige que a
 * outra pessoa tenha (ou crie) conta e aceite explicitamente, pra ninguém conseguir simplesmente
 * reverter o nome depois de "vender" o ingresso por fora.
 */
export function TransferTicketDialog({ ticketId, onInitiated }: { ticketId: string; onInitiated: () => void }) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Trava síncrona — o estado do React só reflete no DOM (disabled do botão) depois de um ciclo de
  // render, então um duplo clique/duplo Enter bem rápido escapava e mandava 2 convites (2 e-mails).
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await initiateTicketTransfer(ticketId, values.recipientEmail);
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Convite enviado! A pessoa recebe um e-mail para aceitar.");
    reset();
    setOpen(false);
    onInitiated();
  }

  // Só essa função lê/grava o ref (nunca uma função repassada pro handleSubmit do react-hook-form)
  // — evitar o padrão que a regra react-hooks/refs rejeita ("ref lido durante o render").
  async function onFormSubmit(e: FormEvent) {
    if (submittingRef.current) {
      e.preventDefault();
      return;
    }
    submittingRef.current = true;
    try {
      await handleSubmit(onSubmit)(e);
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1 text-muted-foreground hover:underline">
          <Send className="size-3.5" />
          Transferir
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transferir ingresso para outra conta</DialogTitle>
          <DialogDescription>
            A pessoa precisa ter (ou criar) uma conta com este e-mail e aceitar explicitamente antes da
            titularidade mudar de verdade. Só é possível transferir antes do check-in.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onFormSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recipientEmail">E-mail de quem vai receber</Label>
            <Input id="recipientEmail" type="email" placeholder="nome@email.com" {...register("recipientEmail")} />
            {errors.recipientEmail && (
              <p className="text-sm text-destructive">{errors.recipientEmail.message}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Enviando..." : "Enviar convite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
