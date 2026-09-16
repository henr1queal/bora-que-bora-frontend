"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ExternalLink, Pencil, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import {
  getLatestWalletVerification,
  linkPaymentAccount,
  requestWalletVerification,
} from "@/lib/api/core-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { formatCurrencyBRL } from "@/lib/format";
import type { CompanyOutput, WalletVerificationOutput } from "@/lib/types";

const schema = z.object({ walletId: z.string().min(1, "Informe o walletId.") });
type FormValues = z.infer<typeof schema>;

const POLL_INTERVAL_MS = 4000;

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

  return (
    <ChangeWalletDialog
      companyId={company.id}
      currentWalletId={company.asaasWalletId}
      walletVerifiedAt={company.walletVerifiedAt}
      onChanged={onChanged}
    />
  );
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
  walletVerifiedAt,
  onChanged,
}: {
  companyId: string;
  currentWalletId: string;
  walletVerifiedAt: string | null;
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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-4" />
          Conta de pagamento vinculada
        </p>
        <p className="font-mono text-xs text-muted-foreground">{currentWalletId}</p>
        <WalletVerificationSection
          companyId={companyId}
          walletVerifiedAt={walletVerifiedAt}
          onVerified={onChanged}
        />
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

/**
 * walletId vinculado não é o mesmo que walletId testado — a auditoria apontou que linkPaymentAccount
 * nunca confirmou que a conta de fato recebe. Este componente conduz o pagamento de teste (valor
 * pequeno, estornado automaticamente) e faz polling enquanto ele estiver pendente.
 */
function WalletVerificationSection({
  companyId,
  walletVerifiedAt,
  onVerified,
}: {
  companyId: string;
  walletVerifiedAt: string | null;
  onVerified: () => void;
}) {
  const [verification, setVerification] = useState<WalletVerificationOutput | null | undefined>(undefined);
  const [isRequesting, setIsRequesting] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  useEffect(() => {
    if (walletVerifiedAt) return;
    let cancelled = false;

    async function poll() {
      const result = await getLatestWalletVerification(companyId);
      if (cancelled) return;
      const data = result.ok ? (result.data ?? null) : null;
      setVerification(data);
      if (data?.status === "PAID") {
        stopPolling();
        toast.success("Recebimento confirmado! O valor de teste volta pra você automaticamente em instantes.");
        onVerified();
      } else if (data?.status === "FAILED" || data?.status === "REFUNDED" || !data) {
        stopPolling();
      }
    }

    poll();
    pollRef.current = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      stopPolling();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, walletVerifiedAt]);

  async function handleTest() {
    setIsRequesting(true);
    const result = await requestWalletVerification(companyId);
    setIsRequesting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    setVerification(result.data);
    stopPolling();
    pollRef.current = setInterval(async () => {
      const polled = await getLatestWalletVerification(companyId);
      if (!polled.ok) return;
      const data = polled.data ?? null;
      setVerification(data);
      if (data?.status === "PAID") {
        stopPolling();
        toast.success("Recebimento confirmado! O valor de teste volta pra você automaticamente em instantes.");
        onVerified();
      } else if (data?.status === "FAILED" || data?.status === "REFUNDED") {
        stopPolling();
      }
    }, POLL_INTERVAL_MS);

    if (result.data.checkoutUrl) {
      window.open(result.data.checkoutUrl, "_blank", "noopener,noreferrer");
    }
  }

  if (walletVerifiedAt) {
    return (
      <Badge
        variant="outline"
        className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
      >
        <ShieldCheck className="size-3.5" />
        Recebimento verificado
      </Badge>
    );
  }

  if (verification === undefined) {
    return <p className="text-xs text-muted-foreground">Verificando status do recebimento...</p>;
  }

  if (verification?.status === "PENDING_CHECKOUT" || verification?.status === "AWAITING_PAYMENT") {
    const hasCheckoutUrl = !!verification.checkoutUrl;
    return (
      <div className="space-y-2">
        <Badge
          variant="outline"
          className="gap-1 border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400"
        >
          <ShieldAlert className="size-3.5" />
          {hasCheckoutUrl ? "Aguardando pagamento de teste" : "Gerando cobrança de teste..."}
        </Badge>
        {hasCheckoutUrl ? (
          <>
            <p className="text-xs text-muted-foreground">
              Pague a cobrança de {formatCurrencyBRL(verification.amount)} pra confirmar o recebimento
              — o valor volta pra você automaticamente logo em seguida.
            </p>
            <a
              href={verification.checkoutUrl ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Pagar cobrança de teste
              <ExternalLink className="size-3.5" />
            </a>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Só um instante — preparando a cobrança de teste. Se isso não mudar em menos de um minuto,
            tente de novo abaixo.
          </p>
        )}
        <div>
          <Button type="button" variant="ghost" size="sm" onClick={handleTest} disabled={isRequesting}>
            {isRequesting ? "Gerando cobrança de teste..." : "Cancelar e tentar de novo"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Badge
        variant="outline"
        className="gap-1 border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400"
      >
        <ShieldQuestion className="size-3.5" />
        Recebimento não testado
      </Badge>
      {verification?.status === "FAILED" && verification.failureReason && (
        <p className="text-xs text-destructive">{verification.failureReason}</p>
      )}
      <div>
        <Button type="button" variant="outline" size="sm" onClick={handleTest} disabled={isRequesting}>
          {isRequesting ? "Gerando cobrança de teste..." : "Testar recebimento"}
        </Button>
      </div>
    </div>
  );
}
