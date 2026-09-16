import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateLong } from "@/lib/format";
import type { EventOutput } from "@/lib/types";

const GRADIENTS = [
  "from-violet-600 via-fuchsia-600 to-orange-500",
  "from-indigo-600 via-violet-600 to-pink-500",
  "from-fuchsia-600 via-purple-600 to-amber-500",
  "from-purple-700 via-violet-600 to-rose-500",
];

function gradientFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return GRADIENTS[hash % GRADIENTS.length];
}

export function EventCard({ event }: { event: EventOutput }) {
  return (
    <Link
      href={`/eventos/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-md transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
    >
      <div className={`relative flex h-36 items-end overflow-hidden bg-gradient-to-br p-4 ${gradientFor(event.id)}`}>
        {event.imageThumbnailUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- host arbitrário (bucket OCI), não vale configurar remotePatterns
          <img
            src={event.imageThumbnailUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.25),transparent_60%)]" />
        <div className="relative flex gap-1.5">
          <Badge variant="secondary" className="bg-white/95 text-foreground shadow-sm">
            {event.state}
          </Badge>
          {event.endedAt && (
            <Badge variant="secondary" className="bg-white/95 text-foreground shadow-sm">
              Encerrado
            </Badge>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 font-semibold leading-snug transition-colors group-hover:text-primary">
          {event.name}
        </h3>
        <div className="mt-auto flex flex-col gap-1 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4 shrink-0" />
            {formatDateLong(event.startsAt)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="size-4 shrink-0" />
            {event.city}, {event.state}
          </span>
        </div>
      </div>
    </Link>
  );
}
