"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, ExternalLink, Lock, QrCode } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { EventForm } from "@/components/producer/event-form";
import { EventImageUploader } from "@/components/producer/event-image-uploader";
import { EventOrdersList } from "@/components/producer/event-orders-list";
import { EventStaffCard } from "@/components/producer/event-staff-card";
import { NotFoundState } from "@/components/not-found-state";
import { CreateTicketTypeForm } from "@/components/producer/create-ticket-type-form";
import { TicketTypeManager } from "@/components/producer/ticket-type-manager";
import {
  cancelEvent,
  getEventAuthed,
  listTicketTypesAuthed,
  publishEvent,
  updateEvent,
} from "@/lib/api/core-client";
import { revalidateTagClient } from "@/lib/revalidate-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { EventFormInput } from "@/lib/api/core-client";
import type { EventOutput, EventStatus, TicketTypeOutput } from "@/lib/types";

const STATUS_LABEL: Record<EventStatus, string> = {
  DRAFT: "Rascunho",
  PUBLISHED: "Publicado",
  CANCELLED: "Cancelado",
};

export default function ManageEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useRequireSession();
  const { session: authSession } = useAuth();

  const [event, setEvent] = useState<EventOutput | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketTypeOutput[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const load = useCallback(async () => {
    if (!authSession) return;
    const eventResult = await getEventAuthed(id);
    if (!eventResult.ok) {
      setLoadError(eventResult.message);
      return;
    }
    // GET /events/{id} também serve a página pública — evento publicado retorna 200 pra qualquer
    // um. A checagem de dono acontece aqui, no frontend, antes de renderizar qualquer controle
    // administrativo (edição, publicar/cancelar, ingressos, pedidos, equipe).
    if (eventResult.data.companyId !== authSession.companyId) {
      setNotFound(true);
      return;
    }
    setEvent(eventResult.data);
    const ticketTypesResult = await listTicketTypesAuthed(id);
    if (ticketTypesResult.ok) setTicketTypes(ticketTypesResult.data);
  }, [authSession, id]);

  useEffect(() => {
    load();
  }, [load]);

  if (!session) return <AuthRedirecting />;

  if (notFound) {
    return <NotFoundState backHref="/painel" backLabel="Voltar pro painel" />;
  }

  if (loadError) {
    return <div className="mx-auto max-w-md px-4 py-16 text-center text-destructive">{loadError}</div>;
  }

  if (!event) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  async function handleUpdate(input: EventFormInput) {
    const result = await updateEvent(id, input);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setEvent(result.data);
    revalidateTagClient(`event:${id}`);
    toast.success("Evento atualizado.");
  }

  async function handlePublish() {
    setIsPublishing(true);
    const result = await publishEvent(id);
    setIsPublishing(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setEvent(result.data);
    revalidateTagClient(`event:${id}`);
    revalidateTagClient("events");
    toast.success("Evento publicado! Já está visível no catálogo.");
  }

  async function handleCancel() {
    setIsCancelling(true);
    const result = await cancelEvent(id);
    setIsCancelling(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setEvent(result.data);
    revalidateTagClient(`event:${id}`);
    revalidateTagClient("events");
    toast.success("Evento cancelado.");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{event.name}</h1>
          <Badge variant={event.status === "PUBLISHED" ? "default" : event.status === "CANCELLED" ? "destructive" : "secondary"}>
            {STATUS_LABEL[event.status]}
          </Badge>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild className="gap-1.5">
            <Link href={`/painel/portaria/${event.id}`}>
              <QrCode className="size-4" />
              Portaria
            </Link>
          </Button>
          {event.status === "PUBLISHED" && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <Link href={`/eventos/${event.id}`} target="_blank">
                Ver página pública
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          )}
          {event.status === "DRAFT" && (
            <Button size="sm" onClick={handlePublish} disabled={isPublishing}>
              {isPublishing ? "Publicando..." : "Publicar evento"}
            </Button>
          )}
          {event.status !== "CANCELLED" && (
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  Cancelar evento
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Cancelar este evento?</DialogTitle>
                  <DialogDescription>
                    Isso estorna automaticamente todos os pedidos já pagos (o split com sua conta também é
                    revertido) e cancela os pedidos ainda aguardando pagamento, de forma assíncrona. Essa
                    ação não pode ser desfeita pelo painel.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="destructive" onClick={handleCancel} disabled={isCancelling}>
                    {isCancelling ? "Cancelando..." : "Sim, cancelar evento"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {event.status !== "DRAFT" && (
        <Alert className="mb-6">
          <Lock className="size-4" />
          <AlertTitle>Evento {event.status === "PUBLISHED" ? "publicado" : "cancelado"}</AlertTitle>
          <AlertDescription>
            Depois que o evento é publicado, não é mais possível editar a data/hora do evento nem criar
            ou alterar tipos de ingresso e lotes. Isso vale mesmo se você cancelar o evento em seguida.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="detalhes">
        <TabsList className="mb-6">
          <TabsTrigger value="detalhes">Detalhes</TabsTrigger>
          <TabsTrigger value="ingressos">Ingressos</TabsTrigger>
          <TabsTrigger value="compradores">Compradores</TabsTrigger>
          <TabsTrigger value="equipe">Equipe</TabsTrigger>
        </TabsList>

        <TabsContent value="detalhes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Imagem de capa</CardTitle>
            </CardHeader>
            <CardContent>
              <EventImageUploader
                eventId={id}
                imageThumbnailUrl={event.imageThumbnailUrl}
                onUploaded={setEvent}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Editar evento</CardTitle>
            </CardHeader>
            <CardContent>
              <EventForm
                defaultValues={{
                  name: event.name,
                  description: event.description,
                  state: event.state,
                  city: event.city,
                  street: event.street,
                  startsAt: event.startsAt,
                }}
                onSubmit={handleUpdate}
                submitLabel="Salvar alterações"
                startsAtLocked={event.status !== "DRAFT"}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ingressos" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Novo tipo de ingresso</CardTitle>
            </CardHeader>
            <CardContent>
              <CreateTicketTypeForm
                eventId={id}
                nextDisplayOrder={ticketTypes?.length ?? 0}
                onCreated={load}
                disabled={event.status !== "DRAFT"}
              />
            </CardContent>
          </Card>

          {ticketTypes === null ? (
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          ) : ticketTypes.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">Nenhum tipo de ingresso criado ainda.</p>
          ) : (
            <div className="space-y-4">
              {ticketTypes
                .slice()
                .sort((a, b) => a.displayOrder - b.displayOrder)
                .map((tt) => (
                  <TicketTypeManager
                    key={tt.id}
                    ticketType={tt}
                    disabled={event.status !== "DRAFT"}
                  />
                ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="compradores">
          <EventOrdersList eventId={id} />
        </TabsContent>

        <TabsContent value="equipe">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quem valida ingresso deste evento</CardTitle>
            </CardHeader>
            <CardContent>
              <EventStaffCard eventId={id} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
