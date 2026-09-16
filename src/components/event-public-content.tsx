import { Building2, CalendarDays, Mail, MapPin, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PurchasePanel } from "@/components/purchase-panel";
import { AGE_RATING_COLORS, AGE_RATING_LABELS, BRAZILIAN_STATE_NAMES } from "@/lib/types";
import { formatDateLong, formatHolderNameChangePolicy, formatRefundPolicy, formatTime, maskCpfCnpj, maskPhone } from "@/lib/format";
import type { BatchOutput, CompanyOutput, EventOutput, TicketTypeOutput } from "@/lib/types";

interface TicketTypeWithBatches {
  ticketType: TicketTypeOutput;
  batches: BatchOutput[];
}

/**
 * Conteúdo visual da página do evento — compartilhado entre a página pública
 * (`app/eventos/[id]/page.tsx`, Server Component sem sessão) e o preview autenticado do produtor
 * (`app/painel/eventos/[id]/preview/page.tsx`). Recebe os dados já resolvidos, nunca busca nada
 * sozinho, pra funcionar igual dos dois lados.
 */
export function EventPublicContent({
  event,
  company,
  ticketTypesWithBatches,
  disablePurchase = false,
}: {
  event: EventOutput;
  company: CompanyOutput | null;
  ticketTypesWithBatches: TicketTypeWithBatches[];
  disablePurchase?: boolean;
}) {
  return (
    <>
      {event.status === "CANCELLED" && (
        <div className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          Este evento foi cancelado pela produtora.
        </div>
      )}

      {event.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- host arbitrário (bucket OCI), não vale configurar remotePatterns
        <img
          src={event.imageUrl}
          alt={event.name}
          className="mb-6 max-h-96 w-full rounded-2xl object-cover shadow-md"
        />
      )}

      <div className="mb-6">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{BRAZILIAN_STATE_NAMES[event.state]}</Badge>
          {event.ageRating && (
            <Badge className={AGE_RATING_COLORS[event.ageRating]}>
              Classificação {AGE_RATING_LABELS[event.ageRating]}
            </Badge>
          )}
        </div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{event.name}</h1>
        {company && <p className="mt-2 text-muted-foreground">Produzido por {company.name}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {formatRefundPolicy(event.refundCutoffHours)}{" "}
          {formatHolderNameChangePolicy(event.holderNameChangeEnabled, event.holderNameChangeCutoffHours)}
        </p>
      </div>

      <div className="mb-8 grid gap-3 rounded-2xl border bg-card p-5 shadow-md sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="font-medium capitalize">{formatDateLong(event.startsAt)}</p>
            <p className="text-sm text-muted-foreground">{formatTime(event.startsAt)}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="font-medium">{event.street || `${event.city}, ${event.state}`}</p>
            <p className="text-sm text-muted-foreground">
              {event.city}, {event.state}
            </p>
          </div>
        </div>
      </div>

      {/* No mobile os ingressos vêm antes da descrição (o que converte é a compra, a descrição é
          conteúdo de apoio); no desktop viram uma coluna fixa ao lado, sempre visível ao rolar. */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
        <div className="order-2 lg:order-1">
          {event.description && (
            <div
              className="prose prose-neutral dark:prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: event.description }}
            />
          )}

          {company && (company.about || company.document || company.contactPhone || company.contactEmail) && (
            <Card className="mt-8">
              <CardHeader>
                <CardTitle className="text-base">Sobre a produtora</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {company.about && (
                  <p className="whitespace-pre-line text-sm text-muted-foreground">{company.about}</p>
                )}
                <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-6">
                  <span className="flex items-center gap-2">
                    <Building2 className="size-4 shrink-0" />
                    {company.name}
                    {company.document && ` · ${maskCpfCnpj(company.document)}`}
                  </span>
                  {company.contactPhone && (
                    <span className="flex items-center gap-2">
                      <Phone className="size-4 shrink-0" />
                      {maskPhone(company.contactPhone)}
                    </span>
                  )}
                  {company.contactEmail && (
                    <span className="flex items-center gap-2">
                      <Mail className="size-4 shrink-0" />
                      {company.contactEmail}
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        <div className="order-1 lg:order-2 lg:sticky lg:top-20">
          {disablePurchase ? (
            <div className="overflow-hidden rounded-2xl border bg-card shadow-md">
              <div className="border-b p-4">
                <h2 className="font-semibold">Ingressos</h2>
              </div>
              <div className="p-4 text-sm text-muted-foreground">
                A compra fica disponível assim que o evento for publicado.
              </div>
            </div>
          ) : (
            <PurchasePanel
              eventId={event.id}
              eventStatus={event.status}
              ticketTypes={ticketTypesWithBatches}
              ageRating={event.ageRating}
            />
          )}
        </div>
      </div>
    </>
  );
}
