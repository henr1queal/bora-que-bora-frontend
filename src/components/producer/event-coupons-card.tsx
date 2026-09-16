"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Ticket } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createCoupon, listCoupons, updateCoupon } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CouponOutput } from "@/lib/types";

const schema = z.object({
  code: z.string().min(1, "Informe o código do cupom."),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z
    .string()
    .min(1, "Informe o valor do desconto.")
    .refine((v) => Number(v) > 0, "O desconto precisa ser maior que zero."),
  maxUses: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const DISCOUNT_TYPE_LABEL: Record<CouponOutput["discountType"], string> = {
  PERCENTAGE: "%",
  FIXED: "R$",
};

export function EventCouponsCard({ eventId }: { eventId: string }) {
  const [coupons, setCoupons] = useState<CouponOutput[] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { discountType: "PERCENTAGE" },
  });

  function load() {
    listCoupons(eventId).then((result) => {
      if (result.ok) setCoupons(result.data);
    });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    const result = await createCoupon(eventId, {
      code: values.code.toUpperCase(),
      discountType: values.discountType,
      discountValue: values.discountValue,
      maxUses: values.maxUses && values.maxUses.trim() !== "" ? Number(values.maxUses) : null,
      active: true,
    });
    setIsSubmitting(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Cupom criado.");
    reset({ discountType: "PERCENTAGE", code: "", discountValue: "", maxUses: "" });
    load();
  }

  async function handleToggleActive(coupon: CouponOutput) {
    setTogglingId(coupon.id);
    const result = await updateCoupon(eventId, coupon.id, {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      maxUses: coupon.maxUses,
      active: !coupon.active,
    });
    setTogglingId(null);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.data.active ? "Cupom ativado." : "Cupom desativado.");
    load();
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Cupons de desconto valem só para este evento. O comprador aplica o código no checkout antes
        de confirmar a compra.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="col-span-2 space-y-1.5 sm:col-span-1">
          <Label htmlFor="code">Código</Label>
          <Input id="code" placeholder="PROMO10" {...register("code")} />
          {errors.code && <p className="text-xs text-destructive">{errors.code.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="discountType">Tipo</Label>
          <Controller
            control={control}
            name="discountType"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="discountType" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENTAGE">Percentual (%)</SelectItem>
                  <SelectItem value="FIXED">Valor fixo (R$)</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="discountValue">Valor</Label>
          <Input id="discountValue" type="number" min={0.01} step={0.01} {...register("discountValue")} />
          {errors.discountValue && <p className="text-xs text-destructive">{errors.discountValue.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="maxUses">Limite de usos</Label>
          <Input id="maxUses" type="number" min={1} step={1} placeholder="Ilimitado" {...register("maxUses")} />
        </div>
        <div className="col-span-2 sm:col-span-4">
          <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
            <Ticket className="size-4" />
            {isSubmitting ? "Criando..." : "Criar cupom"}
          </Button>
        </div>
      </form>

      {coupons === null ? (
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      ) : coupons.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum cupom criado ainda.</p>
      ) : (
        <div className="space-y-2">
          {coupons.map((coupon) => (
            <div key={coupon.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <div>
                <p className="font-medium">
                  {coupon.code}{" "}
                  <span className="font-normal text-muted-foreground">
                    ·{" "}
                    {coupon.discountType === "PERCENTAGE"
                      ? `${coupon.discountValue}${DISCOUNT_TYPE_LABEL.PERCENTAGE} off`
                      : `${DISCOUNT_TYPE_LABEL.FIXED} ${coupon.discountValue} off`}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {coupon.usesCount} usado{coupon.usesCount === 1 ? "" : "s"}
                  {coupon.maxUses != null ? ` de ${coupon.maxUses}` : " · sem limite"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={coupon.active ? "default" : "secondary"}>
                  {coupon.active ? "Ativo" : "Inativo"}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={togglingId === coupon.id}
                  onClick={() => handleToggleActive(coupon)}
                >
                  {coupon.active ? "Desativar" : "Ativar"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
