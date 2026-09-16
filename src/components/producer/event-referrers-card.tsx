"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createReferrer, listReferrers, updateReferrer } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrencyBRL } from "@/lib/format";
import type { ReferrerOutput } from "@/lib/types";

const schema = z.object({
  name: z.string().min(1, "Informe o nome do divulgador."),
  email: z.string().min(1, "Informe o e-mail.").email("E-mail inválido."),
  commissionPercentage: z
    .string()
    .min(1, "Informe a porcentagem de comissão.")
    .refine((v) => Number(v) > 0 && Number(v) <= 100, "Use um valor entre 0 e 100."),
});

type FormValues = z.infer<typeof schema>;

export function EventReferrersCard({ eventId }: { eventId: string }) {
  const [referrers, setReferrers] = useState<ReferrerOutput[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  // Lido do próprio navegador (não de env var) — garante o domínio real que está servindo a
  // página, sem risco de mostrar "localhost" pra produtora em produção por engano.
  const [siteOrigin, setSiteOrigin] = useState("");

  useEffect(() => {
    setSiteOrigin(window.location.origin);
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  function load() {
    listReferrers(eventId).then((result) => {
      if (result.ok) setReferrers(result.data);
    });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await createReferrer(eventId, {
      name: values.name,
      email: values.email,
      commissionPercentage: values.commissionPercentage,
      active: true,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Divulgador cadastrado.");
    reset();
    load();
  }

  async function handleToggleActive(referrer: ReferrerOutput) {
    setTogglingId(referrer.id);
    const result = await updateReferrer(eventId, referrer.id, {
      name: referrer.name,
      email: referrer.email,
      commissionPercentage: referrer.commissionPercentage,
      active: !referrer.active,
    });
    setTogglingId(null);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.data.active ? "Divulgador ativado." : "Divulgador desativado.");
    load();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Cada divulgador ganha um link próprio pra compartilhar. Sem repasse automático por enquanto
        — o valor abaixo é só um relatório pra você acertar as contas manualmente.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="col-span-2 space-y-1.5 sm:col-span-1">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" placeholder="Nome do divulgador" {...register("name")} />
          {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="col-span-2 space-y-1.5 sm:col-span-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" placeholder="nome@email.com" {...register("email")} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="commissionPercentage">Comissão (%)</Label>
          <Input
            id="commissionPercentage"
            type="number"
            min={0.01}
            max={100}
            step={0.01}
            {...register("commissionPercentage")}
          />
          {errors.commissionPercentage && (
            <p className="text-xs text-destructive">{errors.commissionPercentage.message}</p>
          )}
        </div>
        <div className="col-span-2 sm:col-span-4">
          <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
            <UserPlus className="size-4" />
            {isSubmitting ? "Cadastrando..." : "Cadastrar divulgador"}
          </Button>
        </div>
      </form>

      {referrers === null ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      ) : referrers.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum divulgador cadastrado ainda.</p>
      ) : (
        <div className="space-y-2">
          {referrers.map((referrer) => (
            <div key={referrer.id} className="rounded-lg border px-3 py-2 text-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">
                    {referrer.name}{" "}
                    <span className="font-normal text-muted-foreground">
                      · {referrer.commissionPercentage}% de comissão
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">{referrer.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={referrer.active ? "default" : "secondary"}>
                    {referrer.active ? "Ativo" : "Inativo"}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={togglingId === referrer.id}
                    onClick={() => handleToggleActive(referrer)}
                  >
                    {referrer.active ? "Desativar" : "Ativar"}
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs text-muted-foreground">
                <span className="break-all">
                  Link: {siteOrigin}/eventos/{eventId}?ref={referrer.code}
                </span>
                <span>
                  {referrer.paidOrders} pedido{referrer.paidOrders === 1 ? "" : "s"} pago
                  {referrer.paidOrders === 1 ? "" : "s"} · comissão acumulada{" "}
                  {formatCurrencyBRL(referrer.totalCommissionAmount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
