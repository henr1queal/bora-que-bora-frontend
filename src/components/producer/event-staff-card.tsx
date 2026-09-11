"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { assignEventStaff, listEventStaff, removeEventStaff } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EventStaffOutput } from "@/lib/types";

const schema = z.object({
  email: z.string().min(1, "Informe o e-mail.").email("E-mail inválido."),
});

type FormValues = z.infer<typeof schema>;

export function EventStaffCard({ eventId }: { eventId: string }) {
  const [staff, setStaff] = useState<EventStaffOutput[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function load() {
    const result = await listEventStaff(eventId);
    if (result.ok) setStaff(result.data);
  }

  useEffect(() => {
    let cancelled = false;
    listEventStaff(eventId).then((result) => {
      if (cancelled) return;
      if (result.ok) setStaff(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await assignEventStaff(eventId, values.email);
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(
      result.data.memberStatus === "ACTIVE"
        ? "Adicionado à equipe deste evento."
        : "Convite enviado — a pessoa ganha acesso assim que criar a conta com esse e-mail."
    );
    reset();
    load();
  }

  async function handleRemove(assignmentId: string) {
    const result = await removeEventStaff(eventId, assignmentId);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Removido da equipe deste evento.");
    load();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Só quem está aqui (além de você) consegue validar ingresso deste evento na portaria — a
        autorização é por evento, não por todos os eventos da empresa.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="flex items-end gap-2">
        <div className="flex-1 space-y-1.5">
          <Input placeholder="E-mail da pessoa" {...register("email")} />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
          <UserPlus className="size-4" />
          {isSubmitting ? "Adicionando..." : "Adicionar"}
        </Button>
      </form>

      {staff === null ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      ) : staff.length === 0 ? (
        <p className="text-sm text-muted-foreground">Só você valida ingresso deste evento por enquanto.</p>
      ) : (
        <div className="space-y-2">
          {staff.map((member) => (
            <div key={member.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <div className="flex items-center gap-2">
                <span>{member.email}</span>
                {member.memberStatus === "PENDING" && <Badge variant="outline">Convite pendente</Badge>}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRemove(member.id)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
