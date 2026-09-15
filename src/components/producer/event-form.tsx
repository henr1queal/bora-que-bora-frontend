"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RichTextEditor } from "@/components/rich-text-editor";
import { AGE_RATINGS, AGE_RATING_LABELS, BRAZILIAN_STATES, BRAZILIAN_STATE_NAMES } from "@/lib/types";
import { isoToLocalInputValue, localInputValueToIso } from "@/lib/datetime";
import { stripHtml } from "@/lib/html";
import type { EventFormInput } from "@/lib/api/core-client";
import type { AgeRating } from "@/lib/types";

const schema = z.object({
  name: z.string().min(3, "Informe o nome do evento."),
  description: z.string().refine((html) => stripHtml(html).length > 0, "Descreva o evento."),
  state: z.enum(BRAZILIAN_STATES, { message: "Selecione o estado." }),
  city: z.string().min(1, "Informe a cidade."),
  street: z.string().optional(),
  startsAtLocal: z.string().min(1, "Informe a data e hora do evento."),
  ageRating: z.enum(AGE_RATINGS, { message: "Selecione a classificação indicativa." }),
  refundCutoffHours: z
    .string()
    .min(1, "Informe um número de horas.")
    .refine((v) => /^\d+$/.test(v), "Use um número inteiro de horas (0 ou mais)."),
  holderNameChangeEnabled: z.boolean(),
  holderNameChangeCutoffHours: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export interface EventFormDefaults {
  name: string;
  description: string;
  state: (typeof BRAZILIAN_STATES)[number];
  city: string;
  street: string;
  startsAt: string;
  ageRating: AgeRating | null;
  refundCutoffHours: number;
  holderNameChangeEnabled: boolean;
  holderNameChangeCutoffHours: number | null;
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
    defaultValues: {
      refundCutoffHours: "48",
      holderNameChangeEnabled: true,
      holderNameChangeCutoffHours: "",
      ...(defaultValues
        ? {
            ...defaultValues,
            startsAtLocal: isoToLocalInputValue(defaultValues.startsAt),
            ageRating: defaultValues.ageRating ?? undefined,
            refundCutoffHours: String(defaultValues.refundCutoffHours),
            holderNameChangeCutoffHours:
              defaultValues.holderNameChangeCutoffHours != null
                ? String(defaultValues.holderNameChangeCutoffHours)
                : "",
          }
        : {}),
    },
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
        ageRating: values.ageRating,
        refundCutoffHours: Number(values.refundCutoffHours),
        holderNameChangeEnabled: values.holderNameChangeEnabled,
        holderNameChangeCutoffHours:
          values.holderNameChangeCutoffHours && values.holderNameChangeCutoffHours.trim() !== ""
            ? Number(values.holderNameChangeCutoffHours)
            : null,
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
        <Label htmlFor="ageRating">Classificação indicativa</Label>
        <Controller
          control={control}
          name="ageRating"
          render={({ field }) => (
            <Select value={field.value ?? ""} onValueChange={field.onChange}>
              <SelectTrigger id="ageRating" className="w-full">
                <SelectValue placeholder="Selecione a classificação" />
              </SelectTrigger>
              <SelectContent>
                {AGE_RATINGS.map((rating) => (
                  <SelectItem key={rating} value={rating}>
                    {AGE_RATING_LABELS[rating]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        <p className="text-xs text-muted-foreground">
          Fica visível pra quem compra (na página do evento, no checkout e impressa no ingresso) — o
          sistema não impede ninguém de comprar, é só um aviso explícito.
        </p>
        {errors.ageRating && <p className="text-sm text-destructive">{errors.ageRating.message}</p>}
      </div>

      <div className="space-y-4 rounded-lg border p-4">
        <p className="text-sm font-medium">Políticas de estorno e troca de titularidade</p>

        <div className="space-y-2">
          <Label htmlFor="refundCutoffHours">Bloquear estorno a partir de quantas horas antes do evento</Label>
          <Input id="refundCutoffHours" type="number" min={0} step={1} {...register("refundCutoffHours")} />
          <p className="text-xs text-muted-foreground">
            O comprador sempre pode pedir estorno em até 7 dias da compra (direito do consumidor) —
            esse número só encurta a janela quando o evento está perto. Padrão: 48h. Ingresso já
            validado na portaria nunca pode ser estornado, independente deste prazo.
          </p>
          {errors.refundCutoffHours && (
            <p className="text-sm text-destructive">{errors.refundCutoffHours.message}</p>
          )}
        </div>

        <Controller
          control={control}
          name="holderNameChangeEnabled"
          render={({ field }) => (
            <div className="flex items-start gap-2">
              <Checkbox
                id="holderNameChangeEnabled"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                className="mt-0.5"
              />
              <Label htmlFor="holderNameChangeEnabled" className="text-sm font-normal text-muted-foreground">
                Permitir que o comprador troque o nome do titular do ingresso (sempre bloqueado depois
                do check-in, independente desta opção).
              </Label>
            </div>
          )}
        />

        <div className="space-y-2">
          <Label htmlFor="holderNameChangeCutoffHours">
            Bloquear troca de titular a partir de quantas horas antes do evento (opcional)
          </Label>
          <Input
            id="holderNameChangeCutoffHours"
            type="number"
            min={0}
            step={1}
            placeholder="Sem limite extra além do check-in"
            {...register("holderNameChangeCutoffHours")}
          />
          <p className="text-xs text-muted-foreground">
            Deixe em branco pra permitir a troca até o check-in, sem prazo extra.
          </p>
        </div>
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
