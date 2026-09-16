import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventPublicContent } from "@/components/event-public-content";
import { ApiError } from "@/lib/api/http";
import { getCompany, getEvent, listBatches, listTicketTypes } from "@/lib/api/core";
import { DEFAULT_OG_IMAGE, SITE_URL } from "@/lib/constants";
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
      <EventPublicContent event={event} company={company} ticketTypesWithBatches={ticketTypesWithBatches} />
    </div>
  );
}
