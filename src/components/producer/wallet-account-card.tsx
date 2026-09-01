"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ExternalLink, Pencil } from "lucide-react";
import { linkPaymentAccount } from "@/lib/api/core-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { CompanyOutput } from "@/lib/types";

const schema = z.object({ walletId: z.string().min(1, "Informe o walletId.") });
type FormValues = z.infer<typeof schema>;

export function WalletAccountCard({
  company,
  onChanged,
}: {
  company: CompanyOutput;
  onChanged: () => void;
}) {
  if (!company.asaasWalletId) {
    return <LinkWalletForm companyId={company.id} onLinked={onChanged} />;
  }

  return <ChangeWalletDialog companyId={company.id} currentWalletId={company.asaasWalletId} onChanged={onChanged} />;
}

function LinkWalletForm({ companyId, onLinked }: { companyId: string; onLinked: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await linkPaymentAccount(companyId, values.walletId.trim());
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success("Conta de pagamento vinculada! Agora você já pode publicar eventos.");
    onLinked();
  }

  return (
    <div className="space-y-4">
      <Alert>
        <AlertTriangle className="size-4" />
        <AlertTitle>Antes de publicar, vincule sua conta de pagamento</AlertTitle>
        <AlertDescription>
          O Bora que bora usa split de pagamento direto pela Asaas — o dinheiro das vendas vai direto pra
          sua conta, a plataforma nunca fica com ele. Crie (ou acesse) sua própria conta na Asaas fora
          daqui e cole o <strong>walletId</strong> dela abaixo.
          <a
            href="https://www.asaas.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-1 font-medium text-primary hover:underline"
          >
            Acessar Asaas
            <ExternalLink className="size-3.5" />
          </a>
        </AlertDescription>
      </Alert>

      <form onSubmit={handleSubmit(onSubmit)} className="flex items-end gap-3">
        <div className="flex-1 space-y-2">
          <Label htmlFor="walletId">walletId</Label>
          <Input id="walletId" placeholder="wal_xxxxxxxxxxxx" {...register("walletId")} />
          {errors.walletId && <p className="text-sm text-destructive">{errors.walletId.message}</p>}
        </div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Vinculando..." : "Vincular"}
        </Button>
      </form>
    </div>
  );
}

function ChangeWalletDialog({
  companyId,
  currentWalletId,
  onChanged,
}: {
  companyId: string;
  currentWalletId: string;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { walletId: currentWalletId } });

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await linkPaymentAccount(companyId, values.walletId.trim());
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    setOpen(false);
    toast.success("walletId atualizado.");
    onChanged();
  }

  return (
    <div className="flex items-center justify-between rounded-lg border bg-muted/30 p-3">
      <div>
        <p className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-4" />
          Conta de pagamento vinculada
        </p>
        <p className="mt-0.5 font-mono text-xs text-muted-foreground">{currentWalletId}</p>
      </div>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) reset({ walletId: currentWalletId });
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5">
            <Pencil className="size-3.5" />
            Alterar
          </Button>
        </DialogTrigger>
        <DialogContent>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogHeader>
              <DialogTitle>Alterar conta de pagamento?</DialogTitle>
              <DialogDescription>
                Isso substitui o walletId vinculado a esta empresa. Vendas confirmadas depois dessa
                troca vão ser repassadas pra conta Asaas nova — confira se o walletId está certo antes
                de confirmar.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2 py-2">
              <Label htmlFor="new-walletId">Novo walletId</Label>
              <Input id="new-walletId" {...register("walletId")} />
              {errors.walletId && <p className="text-sm text-destructive">{errors.walletId.message}</p>}
            </div>
            <DialogFooter>
              <Button type="submit" variant="destructive" disabled={isSubmitting}>
                {isSubmitting ? "Salvando..." : "Sim, alterar conta de pagamento"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
