"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Trash2, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { inviteCompanyMember, listCompanyMembers, removeCompanyMember } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CompanyMemberOutput } from "@/lib/types";

const schema = z.object({
  email: z.string().min(1, "Informe o e-mail.").email("E-mail inválido."),
});

type FormValues = z.infer<typeof schema>;

export function TeamMembersCard({ companyId }: { companyId: string }) {
  const [members, setMembers] = useState<CompanyMemberOutput[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function load() {
    const result = await listCompanyMembers(companyId);
    if (result.ok) setMembers(result.data);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await inviteCompanyMember(companyId, values.email);
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success(
      result.data.status === "ACTIVE"
        ? "Adicionado à equipe."
        : "Convite registrado — a pessoa entra pra equipe assim que criar a conta com esse e-mail."
    );
    reset();
    load();
  }

  async function handleRemove(memberId: string) {
    const result = await removeCompanyMember(companyId, memberId);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Removido da equipe.");
    load();
  }

  return (
    <div className="space-y-4">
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

      {members === null ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      ) : members.length === 0 ? (
        <p className="text-sm text-muted-foreground">Só você valida ingressos na portaria por enquanto.</p>
      ) : (
        <div className="space-y-2">
          {members.map((member) => (
            <div key={member.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <div className="flex items-center gap-2">
                <span>{member.email}</span>
                {member.status === "PENDING" && <Badge variant="outline">Convite pendente</Badge>}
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
