"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-context";
import { createCompany } from "@/lib/api/core-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCpfCnpj, formatPhone } from "@/lib/masks";

const schema = z.object({
  name: z.string().min(2, "Informe o nome da empresa/produtora."),
  document: z
    .string()
    .min(1, "Informe o CPF ou CNPJ.")
    .refine((v) => {
      const digits = v.replace(/\D/g, "");
      return digits.length === 11 || digits.length === 14;
    }, "CPF ou CNPJ inválido."),
  contactEmail: z.string().min(1, "Informe um e-mail de contato.").email("E-mail inválido."),
  contactPhone: z.string().min(8, "Informe um telefone válido."),
});

type FormValues = z.infer<typeof schema>;

export function CreateCompanyForm() {
  const { session, setCompanyId } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { contactEmail: session?.email ?? "" },
  });

  async function onSubmit(values: FormValues) {
    if (!session) return;
    setIsSubmitting(true);
    const result = await createCompany({
      ...values,
      document: values.document.replace(/\D/g, ""),
      about: "",
    });
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    setCompanyId(result.data.id);
    toast.success("Empresa criada! Agora vincule sua conta de pagamento pra poder publicar eventos.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Crie sua empresa</CardTitle>
        <CardDescription>
          Pra publicar eventos e vender ingressos, primeiro cadastre sua produtora. Cada usuário pode ter
          no máximo uma empresa.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome da empresa</Label>
            <Input id="name" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="document">CPF/CNPJ</Label>
              <Controller
                control={control}
                name="document"
                render={({ field }) => (
                  <Input
                    id="document"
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
              <Label htmlFor="contactPhone">Telefone de contato</Label>
              <Controller
                control={control}
                name="contactPhone"
                render={({ field }) => (
                  <Input
                    id="contactPhone"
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
            <Label htmlFor="contactEmail">E-mail de contato</Label>
            <Input id="contactEmail" type="email" {...register("contactEmail")} />
            {errors.contactEmail && (
              <p className="text-sm text-destructive">{errors.contactEmail.message}</p>
            )}
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Criando..." : "Criar empresa"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
