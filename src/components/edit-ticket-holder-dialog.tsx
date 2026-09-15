"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { updateTicketHolderName } from "@/lib/api/core-client";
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
import { isValidFullName } from "@/lib/validation/full-name";

const schema = z.object({
  holderName: z
    .string()
    .min(1, "Informe o nome de quem vai usar o ingresso.")
    .refine(isValidFullName, "Informe nome e sobrenome."),
});

type FormValues = z.infer<typeof schema>;

export function EditTicketHolderDialog({
  ticketId,
  currentHolderName,
  onChanged,
}: {
  ticketId: string;
  currentHolderName: string;
  onChanged: (holderName: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { holderName: currentHolderName },
  });

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await updateTicketHolderName(ticketId, values.holderName);
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Titular do ingresso atualizado.");
    onChanged(result.data.holderName ?? values.holderName);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex items-center gap-1 text-muted-foreground hover:underline">
          <Pencil className="size-3.5" />
          Editar
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Alterar titular do ingresso</DialogTitle>
          <DialogDescription>
            O nome de quem vai entrar no evento com este ingresso. Só é possível alterar antes do check-in.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="holderName">Nome do titular</Label>
            <Input id="holderName" placeholder="Nome e sobrenome" {...register("holderName")} />
            {errors.holderName && <p className="text-sm text-destructive">{errors.holderName.message}</p>}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
