"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { listMyDoorControlEvents } from "@/lib/api/core-client";
import { formatDateLong } from "@/lib/format";
import type { MyDoorControlEventOutput } from "@/lib/types";

export default function PortariaSelectEventPage() {
  const session = useRequireSession();
  const [events, setEvents] = useState<MyDoorControlEventOutput[] | null>(null);

  useEffect(() => {
    if (!session) return;
    listMyDoorControlEvents().then((result) => {
      if (result.ok) setEvents(result.data);
    });
  }, [session]);

  if (!session) return <AuthRedirecting />;

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Portaria</h1>

      {events === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : events.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          Você ainda não tem nenhum evento pra validar ingresso.
        </p>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <Link
              key={event.eventId}
              href={`/painel/portaria/${event.eventId}`}
              className="flex flex-col rounded-xl border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <p className="font-medium">{event.eventName}</p>
              <p className="text-sm capitalize text-muted-foreground">
                {event.companyName} · {formatDateLong(event.startsAt)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
