"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Pencil } from "lucide-react";
import { updateCompany } from "@/lib/api/core-client";
import { revalidateTagClient } from "@/lib/revalidate-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatCpfCnpj, formatPhone } from "@/lib/masks";
import { isValidCpfCnpjShape, normalizeCpfCnpj } from "@/lib/validation/cpf-cnpj";
import type { CompanyOutput } from "@/lib/types";

const ABOUT_MAX = 1000;

// Só edição (não cadastro novo) — o backend não trava documento inválido/nulo aqui de propósito
// (empresas já existentes continuam editando o resto do perfil sem precisar regularizar o CNPJ na
// hora). Aceita CPF ou CNPJ (formato/tamanho), sem checksum — mesma leniência de sempre.
const schema = z.object({
  name: z.string().min(2, "Informe o nome da empresa/produtora."),
  document: z.string().min(1, "Informe o CPF ou CNPJ.").refine(isValidCpfCnpjShape, "CPF ou CNPJ inválido."),
  contactEmail: z.string().min(1, "Informe um e-mail de contato.").email("E-mail inválido."),
  contactPhone: z.string().min(8, "Informe um telefone válido."),
  about: z.string().max(ABOUT_MAX, `Máximo de ${ABOUT_MAX} caracteres.`),
});

type FormValues = z.infer<typeof schema>;

export function EditCompanyProfileDialog({
  company,
  onChanged,
}: {
  company: CompanyOutput;
  onChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultsFrom(company),
  });

  const aboutLength = watch("about")?.length ?? 0;

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await updateCompany(company.id, {
      ...values,
      document: normalizeCpfCnpj(values.document),
    });
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    setOpen(false);
    toast.success("Perfil da empresa atualizado.");
    revalidateTagClient(`company:${company.id}`);
    onChanged();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) reset(defaultsFrom(company));
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <Pencil className="size-3.5" />
          Editar perfil
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Editar perfil da empresa</DialogTitle>
            <DialogDescription>
              Essas informações ficam visíveis para quem compra ingresso, na página do evento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="edit-name">Nome da empresa</Label>
            <Input id="edit-name" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-document">CPF/CNPJ</Label>
              <Controller
                control={control}
                name="document"
                render={({ field }) => (
                  <Input
                    id="edit-document"
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(formatCpfCnpj(e.target.value))}
                    onBlur={field.onBlur}
                    inputMode="numeric"
                  />
                )}
              />
              {errors.document && <p className="text-sm text-destructive">{errors.document.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-contactPhone">Telefone de contato</Label>
              <Controller
                control={control}
                name="contactPhone"
                render={({ field }) => (
                  <Input
                    id="edit-contactPhone"
                    value={field.value ?? ""}
                    onChange={(e) => field.onChange(formatPhone(e.target.value))}
                    onBlur={field.onBlur}
                    inputMode="numeric"
                  />
                )}
              />
              {errors.contactPhone && (
                <p className="text-sm text-destructive">{errors.contactPhone.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-contactEmail">E-mail de contato</Label>
            <Input id="edit-contactEmail" type="email" {...register("contactEmail")} />
            {errors.contactEmail && (
              <p className="text-sm text-destructive">{errors.contactEmail.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="edit-about">Sobre a empresa</Label>
              <span className="text-xs text-muted-foreground">
                {aboutLength}/{ABOUT_MAX}
              </span>
            </div>
            <Textarea
              id="edit-about"
              rows={5}
              maxLength={ABOUT_MAX}
              placeholder="Conte pra quem compra quem é a produtora por trás dos shows."
              {...register("about")}
            />
            {errors.about && <p className="text-sm text-destructive">{errors.about.message}</p>}
          </div>

          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function defaultsFrom(company: CompanyOutput): FormValues {
  return {
    name: company.name,
    document: company.document ?? "",
    contactEmail: company.contactEmail ?? "",
    contactPhone: company.contactPhone ?? "",
    about: company.about ?? "",
  };
}
