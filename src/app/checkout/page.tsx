"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { getCheckoutSummariesAction, type CheckoutSummary } from "@/lib/actions/checkout";
import { checkoutAction } from "@/lib/actions/purchase";
import { checkoutCart, paymentQueue } from "@/lib/cart";
import { updateBuyerProfile, validateCoupon } from "@/lib/api/core-client";
import { readReferralCode } from "@/lib/referral";
import type { CouponValidationOutput } from "@/lib/types";
import { ReservationCountdown } from "@/components/reservation-countdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatCurrencyBRL, maskCpfCnpj, maskPhone } from "@/lib/format";
import { SERVICE_FEE_PERCENTAGE } from "@/lib/constants";
import { lookupCep } from "@/lib/viacep";
import { AGE_RATING_COLORS, AGE_RATING_LABELS } from "@/lib/types";
import { isValidCpfCnpjShape, normalizeCpfCnpj } from "@/lib/validation/cpf-cnpj";
import { isValidFullName } from "@/lib/validation/full-name";

const schema = z.object({
  buyerName: z
    .string()
    .min(2, "Informe seu nome completo.")
    .refine(isValidFullName, "Informe nome e sobrenome."),
  buyerEmail: z.string().min(1, "Informe seu e-mail.").email("E-mail inválido."),
  buyerCpfCnpj: z
    .string()
    .min(1, "Informe seu CPF ou CNPJ.")
    .refine(isValidCpfCnpjShape, "CPF ou CNPJ inválido."),
  buyerPhone: z.string().min(8, "Informe um telefone válido."),
  buyerAddress: z.string().min(2, "Informe o endereço."),
  buyerAddressNumber: z.string().min(1, "Informe o número."),
  buyerPostalCode: z.string().min(8, "Informe o CEP."),
  buyerProvince: z.string().min(2, "Informe o bairro."),
  ageConfirmed: z.boolean().refine((v) => v === true, "Confirme a idade mínima dos titulares antes de continuar."),
});

type FormValues = z.infer<typeof schema>;

export default function CheckoutPage() {
  const session = useRequireSession();
  const router = useRouter();
  const { session: authSession, setSession } = useAuth();

  const [summaries, setSummaries] = useState<CheckoutSummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expired, setExpired] = useState(false);
  const [holderNames, setHolderNames] = useState<Record<string, string[]>>({});
  const [profileHydrated, setProfileHydrated] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationOutput | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  useEffect(() => {
    const cart = checkoutCart.read();
    if (!cart || cart.length === 0) {
      setLoadError("Não encontramos nenhuma reserva em andamento. Volte ao evento e escolha seus ingressos.");
      return;
    }
    getCheckoutSummariesAction(cart).then((result) => {
      if (!result.ok) {
        setLoadError(result.message);
        return;
      }
      setSummaries(result.data);
      setHolderNames(
        Object.fromEntries(
          result.data.map((s) => [s.reservationId, Array.from({ length: s.quantity }, () => "")])
        )
      );
    });
  }, []);

  function updateHolderName(reservationId: string, index: number, value: string) {
    setHolderNames((prev) => {
      const names = [...(prev[reservationId] ?? [])];
      names[index] = value;
      return { ...prev, [reservationId]: names };
    });
  }

  async function handleApplyCoupon() {
    if (!summaries || !couponCode.trim()) return;
    setIsValidatingCoupon(true);
    const result = await validateCoupon(summaries[0].eventId, couponCode.trim());
    setIsValidatingCoupon(false);
    if (!result.ok) {
      toast.error(result.message);
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(result.data);
    if (!result.data.valid) toast.error(result.data.message);
    else toast.success("Cupom aplicado!");
  }

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { buyerName: authSession?.name ?? "", buyerEmail: authSession?.email ?? "", ageConfirmed: false },
  });

  // authSession chega assíncrono (via /auth/refresh) — defaultValues do useForm só valem no
  // primeiro render, por isso o reset explícito assim que os dados do comprador ficam disponíveis.
  useEffect(() => {
    if (!authSession || profileHydrated) return;
    reset({
      buyerName: authSession.name ?? "",
      buyerEmail: authSession.email ?? "",
      buyerCpfCnpj: authSession.cpfCnpj ? maskCpfCnpj(authSession.cpfCnpj) : "",
      buyerPhone: authSession.phone ? maskPhone(authSession.phone) : "",
      buyerAddress: authSession.address ?? "",
      buyerAddressNumber: authSession.addressNumber ?? "",
      buyerPostalCode: authSession.postalCode ?? "",
      buyerProvince: authSession.province ?? "",
      ageConfirmed: false,
    });
    setProfileHydrated(true);
  }, [authSession, profileHydrated, reset]);

  const cpfCnpjField = register("buyerCpfCnpj");
  const phoneField = register("buyerPhone");
  const postalCodeField = register("buyerPostalCode");

  async function handlePostalCodeBlur(e: React.FocusEvent<HTMLInputElement>) {
    postalCodeField.onBlur(e);
    const address = await lookupCep(e.target.value);
    if (!address) return;
    if (address.street) setValue("buyerAddress", address.street);
    if (address.neighborhood) setValue("buyerProvince", address.neighborhood);
  }

  if (!session) return <AuthRedirecting />;

  async function onSubmit(values: FormValues) {
    if (!summaries || summaries.length === 0) return;

    for (const summary of summaries) {
      const names = holderNames[summary.reservationId] ?? [];
      if (names.length !== summary.quantity || names.some((n) => !isValidFullName(n))) {
        toast.error(`Informe nome e sobrenome de quem vai usar cada ingresso de "${summary.ticketTypeName}".`);
        return;
      }
    }

    const buyerCpfCnpj = normalizeCpfCnpj(values.buyerCpfCnpj);
    const buyerPostalCode = values.buyerPostalCode.replace(/\D/g, "");
    const buyerPhone = values.buyerPhone.replace(/\D/g, "");

    setIsSubmitting(true);
    const results = await Promise.all(
      summaries.map((summary) =>
        checkoutAction({
          reservationId: summary.reservationId,
          ...values,
          buyerCpfCnpj,
          buyerPostalCode,
          buyerPhone,
          holderNames: holderNames[summary.reservationId].map((n) => n.trim()),
          couponCode: appliedCoupon?.valid ? couponCode.trim() : undefined,
          referrerCode: readReferralCode(summary.eventId),
        }).then((result) => ({ summary, result }))
      )
    );
    setIsSubmitting(false);

    const confirmed: string[] = [];
    for (const { summary, result } of results) {
      if (result.ok) {
        confirmed.push(summary.reservationId);
      } else {
        toast.error(`${summary.ticketTypeName}: ${result.message}`);
      }
    }

    if (confirmed.length === 0) return;

    updateBuyerProfile({
      cpfCnpj: buyerCpfCnpj,
      phone: buyerPhone,
      address: values.buyerAddress,
      addressNumber: values.buyerAddressNumber,
      postalCode: buyerPostalCode,
      province: values.buyerProvince,
    }).then((result) => {
      if (result.ok) setSession(result.data);
    });

    checkoutCart.clear();
    paymentQueue.write(confirmed);
    router.push("/checkout/processando");
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-destructive">{loadError}</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/">Voltar ao catálogo</Link>
        </Button>
      </div>
    );
  }

  if (!summaries) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const total = summaries.reduce((sum, s) => sum + Number(s.unitPrice) * s.quantity, 0);
  const discount = appliedCoupon?.valid
    ? Math.min(
        appliedCoupon.discountType === "PERCENTAGE"
          ? total * (Number(appliedCoupon.discountValue) / 100)
          : Number(appliedCoupon.discountValue),
        total
      )
    : 0;
  const discountedTotal = total - discount;
  const serviceFee = Math.round(discountedTotal * (SERVICE_FEE_PERCENTAGE / 100) * 100) / 100;
  const eventName = summaries[0]?.eventName;
  const ageRating = summaries[0]?.ageRating;
  const earliestExpiresAt = summaries.reduce(
    (min, s) => (s.expiresAt < min ? s.expiresAt : min),
    summaries[0].expiresAt
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Finalizar compra</h1>

      <ReservationCountdown expiresAt={earliestExpiresAt} onExpire={() => setExpired(true)} />

      <Card className="my-6">
        <CardHeader>
          <CardTitle className="text-base">Resumo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">{eventName}</p>
            {ageRating && (
              <Badge className={AGE_RATING_COLORS[ageRating]}>{AGE_RATING_LABELS[ageRating]}</Badge>
            )}
          </div>
          {summaries.map((summary) => (
            <p key={summary.reservationId} className="flex justify-between text-muted-foreground">
              <span>
                {summary.ticketTypeName} · {summary.batchName} · {summary.quantity}x{" "}
                {formatCurrencyBRL(summary.unitPrice)}
              </span>
              <span>{formatCurrencyBRL(Number(summary.unitPrice) * summary.quantity)}</span>
            </p>
          ))}
          <p className="mt-2 flex justify-between border-t pt-2 font-medium">
            <span>Subtotal</span>
            <span>{formatCurrencyBRL(total)}</span>
          </p>
          {discount > 0 && (
            <p className="flex justify-between text-emerald-600 dark:text-emerald-400">
              <span>Cupom {appliedCoupon?.valid && couponCode.trim().toUpperCase()}</span>
              <span>-{formatCurrencyBRL(discount)}</span>
            </p>
          )}
          <p className="flex justify-between text-xs text-muted-foreground">
            <span>+ Taxa de serviço ({SERVICE_FEE_PERCENTAGE}%)</span>
            <span>{formatCurrencyBRL(serviceFee)}</span>
          </p>
          <p className="flex justify-between border-t pt-2 font-semibold">
            <span>Total</span>
            <span>{formatCurrencyBRL(discountedTotal + serviceFee)}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            A taxa de serviço é cobrada pelo gateway de pagamento no momento da cobrança.
          </p>

          <div className="flex items-end gap-2 border-t pt-3">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="couponCode">Cupom de desconto</Label>
              <Input
                id="couponCode"
                placeholder="Código do cupom"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value);
                  setAppliedCoupon(null);
                }}
                disabled={!!appliedCoupon?.valid}
              />
            </div>
            {appliedCoupon?.valid ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAppliedCoupon(null);
                  setCouponCode("");
                }}
              >
                Remover
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleApplyCoupon}
                disabled={isValidatingCoupon || !couponCode.trim()}
              >
                {isValidatingCoupon ? "Validando..." : "Aplicar"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {summaries.length > 1 && (
        <Alert className="mb-6 border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200">
          <AlertTitle className="font-semibold">
            Você vai fazer {summaries.length} pagamentos separados
          </AlertTitle>
          <AlertDescription className="text-amber-900/90 dark:text-amber-200/90">
            <p className="mb-2">Um por tipo de ingresso, processados um de cada vez:</p>
            <ul className="space-y-0.5">
              {summaries.map((summary) => (
                <li key={summary.reservationId} className="flex justify-between">
                  <span>
                    {summary.quantity}x {summary.ticketTypeName}
                  </span>
                  <span>{formatCurrencyBRL(Number(summary.unitPrice) * summary.quantity)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2">Se um deles falhar, os outros continuam normalmente.</p>
          </AlertDescription>
        </Alert>
      )}

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Quem vai usar cada ingresso</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {summaries.map((summary) => (
            <div key={summary.reservationId} className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                {summary.ticketTypeName} · {summary.batchName}
              </p>
              {Array.from({ length: summary.quantity }, (_, index) => (
                <div key={index} className="space-y-1">
                  <Label htmlFor={`holder-${summary.reservationId}-${index}`}>
                    Nome do titular do ingresso {index + 1}
                  </Label>
                  <Input
                    id={`holder-${summary.reservationId}-${index}`}
                    placeholder="Nome e sobrenome"
                    value={holderNames[summary.reservationId]?.[index] ?? ""}
                    onChange={(e) => updateHolderName(summary.reservationId, index, e.target.value)}
                  />
                </div>
              ))}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Seus dados</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="buyerName">Nome completo</Label>
              <Input id="buyerName" {...register("buyerName")} />
              {errors.buyerName && <p className="text-sm text-destructive">{errors.buyerName.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="buyerEmail">E-mail</Label>
              <Input id="buyerEmail" type="email" {...register("buyerEmail")} />
              {errors.buyerEmail && <p className="text-sm text-destructive">{errors.buyerEmail.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="buyerCpfCnpj">CPF/CNPJ</Label>
                <Input
                  id="buyerCpfCnpj"
                  inputMode="numeric"
                  maxLength={18}
                  placeholder="000.000.000-00"
                  {...cpfCnpjField}
                  onChange={(e) => {
                    e.target.value = maskCpfCnpj(e.target.value);
                    cpfCnpjField.onChange(e);
                  }}
                />
                {errors.buyerCpfCnpj && (
                  <p className="text-sm text-destructive">{errors.buyerCpfCnpj.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="buyerPhone">Telefone</Label>
                <Input
                  id="buyerPhone"
                  inputMode="numeric"
                  maxLength={15}
                  placeholder="(00) 00000-0000"
                  {...phoneField}
                  onChange={(e) => {
                    e.target.value = maskPhone(e.target.value);
                    phoneField.onChange(e);
                  }}
                />
                {errors.buyerPhone && <p className="text-sm text-destructive">{errors.buyerPhone.message}</p>}
              </div>
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-4">
              <div className="space-y-2">
                <Label htmlFor="buyerAddress">Endereço</Label>
                <Input id="buyerAddress" {...register("buyerAddress")} />
                {errors.buyerAddress && (
                  <p className="text-sm text-destructive">{errors.buyerAddress.message}</p>
                )}
              </div>
              <div className="w-24 space-y-2">
                <Label htmlFor="buyerAddressNumber">Número</Label>
                <Input id="buyerAddressNumber" {...register("buyerAddressNumber")} />
                {errors.buyerAddressNumber && (
                  <p className="text-sm text-destructive">{errors.buyerAddressNumber.message}</p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="buyerProvince">Bairro</Label>
                <Input id="buyerProvince" {...register("buyerProvince")} />
                {errors.buyerProvince && (
                  <p className="text-sm text-destructive">{errors.buyerProvince.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="buyerPostalCode">CEP</Label>
                <Input id="buyerPostalCode" {...postalCodeField} onBlur={handlePostalCodeBlur} />
                {errors.buyerPostalCode && (
                  <p className="text-sm text-destructive">{errors.buyerPostalCode.message}</p>
                )}
              </div>
            </div>
            <Controller
              control={control}
              name="ageConfirmed"
              render={({ field }) => (
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="ageConfirmed"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="ageConfirmed" className="text-sm font-normal text-muted-foreground">
                    Confirmo que todos os titulares têm a idade mínima exigida para este evento.
                  </Label>
                </div>
              )}
            />
            {errors.ageConfirmed && (
              <p className="text-sm text-destructive">{errors.ageConfirmed.message}</p>
            )}
            <Button
              type="submit"
              size="lg"
              className="w-full bg-cta text-cta-foreground shadow-md shadow-cta/30 hover:bg-cta/90"
              disabled={isSubmitting || expired}
            >
              {expired ? "Reserva expirada" : isSubmitting ? "Enviando..." : "Ir para pagamento"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
