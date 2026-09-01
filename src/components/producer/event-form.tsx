"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RichTextEditor } from "@/components/rich-text-editor";
import { BRAZILIAN_STATES, BRAZILIAN_STATE_NAMES } from "@/lib/types";
import { isoToLocalInputValue, localInputValueToIso } from "@/lib/datetime";
import { stripHtml } from "@/lib/html";
import type { EventFormInput } from "@/lib/api/core-client";

const schema = z.object({
  name: z.string().min(3, "Informe o nome do evento."),
  description: z.string().refine((html) => stripHtml(html).length > 0, "Descreva o evento."),
  state: z.enum(BRAZILIAN_STATES, { message: "Selecione o estado." }),
  city: z.string().min(1, "Informe a cidade."),
  street: z.string().optional(),
  startsAtLocal: z.string().min(1, "Informe a data e hora do evento."),
});

type FormValues = z.infer<typeof schema>;

export interface EventFormDefaults {
  name: string;
  description: string;
  state: (typeof BRAZILIAN_STATES)[number];
  city: string;
  street: string;
  startsAt: string;
}

export function EventForm({
  defaultValues,
  onSubmit,
  submitLabel,
  startsAtLocked,
}: {
  defaultValues?: EventFormDefaults;
  onSubmit: (input: EventFormInput) => Promise<void>;
  submitLabel: string;
  startsAtLocked?: boolean;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues
      ? { ...defaultValues, startsAtLocal: isoToLocalInputValue(defaultValues.startsAt) }
      : undefined,
  });

  async function submit(values: FormValues) {
    setIsSubmitting(true);
    try {
      await onSubmit({
        name: values.name,
        description: values.description,
        state: values.state,
        city: values.city,
        street: values.street ?? "",
        startsAt: localInputValueToIso(values.startsAtLocal),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Nome do evento</Label>
        <Input id="name" {...register("name")} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <RichTextEditor value={field.value ?? ""} onChange={field.onChange} />
          )}
        />
        <p className="text-xs text-muted-foreground">
          Essa descrição também vira conteúdo indexável pelo Google na página do evento — capriche.
        </p>
        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="state">Estado</Label>
          <Controller
            control={control}
            name="state"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <SelectTrigger id="state" className="w-full">
                  <SelectValue placeholder="UF" />
                </SelectTrigger>
                <SelectContent>
                  {BRAZILIAN_STATES.map((uf) => (
                    <SelectItem key={uf} value={uf}>
                      {uf} — {BRAZILIAN_STATE_NAMES[uf]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.state && <p className="text-sm text-destructive">{errors.state.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="city">Cidade</Label>
          <Input id="city" {...register("city")} />
          {errors.city && <p className="text-sm text-destructive">{errors.city.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="street">Endereço</Label>
        <Input id="street" placeholder="Rua, número, ponto de referência..." {...register("street")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="startsAtLocal">Data e hora</Label>
        <Input
          id="startsAtLocal"
          type="datetime-local"
          disabled={startsAtLocked}
          {...register("startsAtLocal")}
        />
        {startsAtLocked && (
          <p className="text-xs text-muted-foreground">
            Não é possível alterar a data/hora depois que o evento é publicado.
          </p>
        )}
        {errors.startsAtLocal && (
          <p className="text-sm text-destructive">{errors.startsAtLocal.message}</p>
        )}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Salvando..." : submitLabel}
      </Button>
    </form>
  );
}
