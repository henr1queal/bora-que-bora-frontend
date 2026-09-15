import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Building2, CalendarDays, Mail, MapPin, Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PurchasePanel } from "@/components/purchase-panel";
import { ApiError } from "@/lib/api/http";
import { getCompany, getEvent, listBatches, listTicketTypes } from "@/lib/api/core";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/constants";
import { AGE_RATING_COLORS, AGE_RATING_LABELS, BRAZILIAN_STATE_NAMES } from "@/lib/types";
import {
  formatDateLong,
  formatHolderNameChangePolicy,
  formatRefundPolicy,
  formatTime,
  maskCpfCnpj,
  maskPhone,
} from "@/lib/format";
import { stripHtml, truncate } from "@/lib/html";
import type { BatchOutput, TicketTypeOutput } from "@/lib/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function loadEvent(id: string) {
  try {
    return await getEvent(id);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 403)) {
      notFound();
    }
    throw err;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const event = await loadEvent(id);

  const plainDescription = truncate(
    stripHtml(event.description) || `${event.name} em ${event.city}, ${event.state}.`,
    160
  );
  const title = `${event.name} — ${event.city}/${event.state}`;
  const url = `${SITE_URL}/eventos/${event.id}`;

  return {
    title,
    description: plainDescription,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description: plainDescription,
      images: [{ url: event.imageUrl ?? DEFAULT_OG_IMAGE, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: plainDescription,
    },
  };
}

interface TicketTypeWithBatches {
  ticketType: TicketTypeOutput;
  batches: BatchOutput[];
}

export default async function EventPage({ params }: PageProps) {
  const { id } = await params;
  const event = await loadEvent(id);

  const [ticketTypes, company] = await Promise.all([
    listTicketTypes(id),
    getCompany(event.companyId).catch(() => null),
  ]);

  const ticketTypesWithBatches: TicketTypeWithBatches[] = await Promise.all(
    ticketTypes.map(async (ticketType) => ({
      ticketType,
      batches: await listBatches(ticketType.id).catch(() => []),
    }))
  );

  const offers = ticketTypesWithBatches
    .map(({ ticketType, batches }) => ({ ticketType, active: batches.find((b) => b.status === "ACTIVE") }))
    .filter((o): o is { ticketType: TicketTypeOutput; active: BatchOutput } => Boolean(o.active))
    .map(({ ticketType, active }) => ({
      "@type": "Offer",
      name: ticketType.name,
      price: active.price,
      priceCurrency: "BRL",
      availability:
        active.quantityAvailable > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      url: `${SITE_URL}/eventos/${event.id}`,
    }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    startDate: event.startsAt,
    eventStatus:
      event.status === "CANCELLED"
        ? "https://schema.org/EventCancelled"
        : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.street || `${event.city}, ${event.state}`,
      address: {
        "@type": "PostalAddress",
        streetAddress: event.street || undefined,
        addressLocality: event.city,
        addressRegion: event.state,
        addressCountry: "BR",
      },
    },
    image: [event.imageUrl ?? DEFAULT_OG_IMAGE],
    description: truncate(stripHtml(event.description), 500),
    ...(company ? { organizer: { "@type": "Organization", name: company.name } } : {}),
    ...(offers.length > 0 ? { offers } : {}),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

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
          <PurchasePanel
            eventId={event.id}
            eventStatus={event.status}
            ticketTypes={ticketTypesWithBatches}
            ageRating={event.ageRating}
          />
        </div>
      </div>
    </div>
  );
}
