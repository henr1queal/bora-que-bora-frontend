"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isoToLocalInputValue, localInputValueToIso } from "@/lib/datetime";

const schema = z.object({
  refundCutoffHours: z
    .string()
    .min(1, "Informe um número de horas.")
    .refine((v) => /^\d+$/.test(v), "Use um número inteiro de horas (0 ou mais)."),
  holderNameChangeEnabled: z.boolean(),
  holderNameChangeCutoffHours: z.string().optional(),
  endsAtLocal: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export interface EventSettingsInput {
  refundCutoffHours: number;
  holderNameChangeEnabled: boolean;
  holderNameChangeCutoffHours: number | null;
  endsAt: string | null;
}

export interface EventSettingsDefaults {
  refundCutoffHours: number;
  holderNameChangeEnabled: boolean;
  holderNameChangeCutoffHours: number | null;
  endsAt: string | null;
}

export function EventSettingsForm({
  defaultValues,
  onSubmit,
}: {
  defaultValues: EventSettingsDefaults;
  onSubmit: (input: EventSettingsInput) => Promise<void>;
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
      refundCutoffHours: String(defaultValues.refundCutoffHours),
      holderNameChangeEnabled: defaultValues.holderNameChangeEnabled,
      holderNameChangeCutoffHours:
        defaultValues.holderNameChangeCutoffHours != null ? String(defaultValues.holderNameChangeCutoffHours) : "",
      endsAtLocal: defaultValues.endsAt ? isoToLocalInputValue(defaultValues.endsAt) : "",
    },
  });

  async function submit(values: FormValues) {
    setIsSubmitting(true);
    try {
      await onSubmit({
        refundCutoffHours: Number(values.refundCutoffHours),
        holderNameChangeEnabled: values.holderNameChangeEnabled,
        holderNameChangeCutoffHours:
          values.holderNameChangeCutoffHours && values.holderNameChangeCutoffHours.trim() !== ""
            ? Number(values.holderNameChangeCutoffHours)
            : null,
        endsAt: values.endsAtLocal && values.endsAtLocal.trim() !== "" ? localInputValueToIso(values.endsAtLocal) : null,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-6">
      <div className="space-y-4">
        <p className="text-sm font-medium">Estorno e transferência de titularidade</p>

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
                Permitir que o titular transfira o ingresso para outra conta (a pessoa precisa aceitar
                o convite; sempre bloqueado depois do check-in, independente desta opção).
              </Label>
            </div>
          )}
        />

        <div className="space-y-2">
          <Label htmlFor="holderNameChangeCutoffHours">
            Bloquear transferência de titularidade a partir de quantas horas antes do evento (opcional)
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

      <div className="space-y-2 border-t pt-4">
        <p className="text-sm font-medium">Encerramento do evento</p>
        <Label htmlFor="endsAtLocal">Encerrar automaticamente em (opcional)</Label>
        <Input id="endsAtLocal" type="datetime-local" {...register("endsAtLocal")} />
        <p className="text-xs text-muted-foreground">
          Nesse horário o portão da portaria fecha sozinho — deixe em branco pra só encerrar
          manualmente pelo card &ldquo;Controle do evento&rdquo;.
        </p>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Salvando..." : "Salvar configurações"}
      </Button>
    </form>
  );
}
