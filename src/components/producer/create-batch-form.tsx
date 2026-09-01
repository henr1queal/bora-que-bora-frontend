"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-context";
import { createBatch } from "@/lib/api/core-client";
import { revalidateTagClient } from "@/lib/revalidate-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  name: z.string().min(1, "Informe o nome do lote."),
  sequence: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1, {
    message: "A sequência precisa ser 1 ou maior.",
  }),
  price: z.string().refine((v) => Number(v) >= 0.01, { message: "Informe um preço válido." }),
  quantityTotal: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1, {
    message: "Informe a quantidade de ingressos do lote.",
  }),
});

type FormValues = z.infer<typeof schema>;

export function CreateBatchForm({
  ticketTypeId,
  nextSequence,
  onCreated,
  disabled,
}: {
  ticketTypeId: string;
  nextSequence: number;
  onCreated: () => void;
  disabled?: boolean;
}) {
  const { session } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { sequence: String(nextSequence), price: "", quantityTotal: "" },
  });

  async function onSubmit(values: FormValues) {
    if (!session) return;
    setIsSubmitting(true);
    const result = await createBatch(ticketTypeId, {
      name: values.name,
      sequence: Number(values.sequence),
      price: Number(values.price),
      quantityTotal: Number(values.quantityTotal),
      startsAt: null,
      endsAt: null,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    revalidateTagClient(`batches:${ticketTypeId}`);
    toast.success("Lote criado.");
    reset({ name: "", sequence: String(nextSequence + 1), price: "", quantityTotal: "" });
    onCreated();
  }

  if (disabled) {
    return (
      <p className="text-sm text-muted-foreground">
        Só é possível criar lotes enquanto o evento está em rascunho.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-3 sm:grid-cols-5 sm:items-end">
      <div className="col-span-2 space-y-1.5 sm:col-span-2">
        <Label htmlFor={`batch-name-${ticketTypeId}`}>Nome do lote</Label>
        <Input id={`batch-name-${ticketTypeId}`} placeholder="1º lote" {...register("name")} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`batch-seq-${ticketTypeId}`}>Sequência</Label>
        <Input id={`batch-seq-${ticketTypeId}`} type="number" {...register("sequence")} />
        {errors.sequence && <p className="text-xs text-destructive">{errors.sequence.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`batch-price-${ticketTypeId}`}>Preço (R$)</Label>
        <Input id={`batch-price-${ticketTypeId}`} type="number" step="0.01" {...register("price")} />
        {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`batch-qty-${ticketTypeId}`}>Qtde.</Label>
        <Input id={`batch-qty-${ticketTypeId}`} type="number" {...register("quantityTotal")} />
        {errors.quantityTotal && <p className="text-xs text-destructive">{errors.quantityTotal.message}</p>}
      </div>
      <Button type="submit" disabled={isSubmitting} className="col-span-2 sm:col-span-5">
        {isSubmitting ? "Criando..." : "Adicionar lote"}
      </Button>
    </form>
  );
}
