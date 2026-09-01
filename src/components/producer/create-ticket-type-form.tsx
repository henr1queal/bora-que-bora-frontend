"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-context";
import { createTicketType } from "@/lib/api/core-client";
import { revalidateTagClient } from "@/lib/revalidate-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  name: z.string().min(1, "Informe o nome do tipo de ingresso."),
  displayOrder: z.string().min(1, "Informe a ordem."),
});

type FormValues = z.infer<typeof schema>;

export function CreateTicketTypeForm({
  eventId,
  nextDisplayOrder,
  onCreated,
  disabled,
}: {
  eventId: string;
  nextDisplayOrder: number;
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
    defaultValues: { displayOrder: String(nextDisplayOrder) },
  });

  async function onSubmit(values: FormValues) {
    if (!session) return;
    setIsSubmitting(true);
    const result = await createTicketType(eventId, {
      name: values.name,
      displayOrder: Number(values.displayOrder),
    });
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    revalidateTagClient(`ticket-types:${eventId}`);
    toast.success("Tipo de ingresso criado como rascunho.");
    reset({ name: "", displayOrder: String(nextDisplayOrder + 1) });
    onCreated();
  }

  if (disabled) {
    return (
      <p className="text-sm text-muted-foreground">
        Só é possível criar tipos de ingresso enquanto o evento está em rascunho.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex items-end gap-3">
      <div className="flex-1 md:space-y-2">
        <Label htmlFor="tt-name">Novo tipo de ingresso</Label>
        <Input id="tt-name" placeholder="Ex: Pista, VIP, Camarote..." {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>
      <div className="w-24 space-y-2">
        <Label htmlFor="tt-order">Ordem</Label>
        <Input id="tt-order" type="number" {...register("displayOrder")} />
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Criando..." : "Adicionar"}
      </Button>
    </form>
  );
}
