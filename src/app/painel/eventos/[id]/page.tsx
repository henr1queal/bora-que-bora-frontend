"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, ExternalLink, Lock, QrCode, ShieldAlert, DoorOpen, DoorClosed } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { EventForm } from "@/components/producer/event-form";
import type { EventDetailsInput } from "@/components/producer/event-form";
import { EventSettingsForm } from "@/components/producer/event-settings-form";
import type { EventSettingsInput } from "@/components/producer/event-settings-form";
import { EventImageUploader } from "@/components/producer/event-image-uploader";
import { EventOrdersList } from "@/components/producer/event-orders-list";
import { EventStatsCard } from "@/components/producer/event-stats-card";
import { EventStaffCard } from "@/components/producer/event-staff-card";
import { EventCouponsCard } from "@/components/producer/event-coupons-card";
import { EventReferrersCard } from "@/components/producer/event-referrers-card";
import { NotFoundState } from "@/components/not-found-state";
import { TypeToConfirmDialog } from "@/components/type-to-confirm-dialog";
import { CreateTicketTypeForm } from "@/components/producer/create-ticket-type-form";
import { TicketTypeManager } from "@/components/producer/ticket-type-manager";
import {
  cancelEvent,
  closeEventGates,
  closeEventSales,
  endEvent,
  getCompany,
  getEventAuthed,
  listTicketTypesAuthed,
  openEventGates,
  publishEvent,
  updateEvent,
} from "@/lib/api/core-client";
import { revalidateTagClient } from "@/lib/revalidate-client";
import { formatDateTime } from "@/lib/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TabsContent } from "@/components/ui/tabs";
import { EventTabs } from "@/components/producer/event-tabs";
import type { EventFormInput } from "@/lib/api/core-client";
import { AGE_RATING_COLORS, AGE_RATING_LABELS } from "@/lib/types";
import type { EventOutput, EventStatus, TicketTypeOutput } from "@/lib/types";

const STATUS_LABEL: Record<EventStatus, string> = {
  DRAFT: "Rascunho",
  PENDING_REVIEW: "Aguardando revisão",
  PUBLISHED: "Publicado",
  CANCELLED: "Cancelado",
};

export default function ManageEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const session = useRequireSession();
  const { session: authSession } = useAuth();

  const [event, setEvent] = useState<EventOutput | null>(null);
  const [walletLinked, setWalletLinked] = useState<boolean | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketTypeOutput[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isTogglingGates, setIsTogglingGates] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [activeTab, setActiveTab] = useState("detalhes");

  const load = useCallback(async () => {
    if (!authSession) return;
    const eventResult = await getEventAuthed(id);
    if (!eventResult.ok) {
      setLoadError(eventResult.message);
      return;
    }
    // GET /events/{id} também serve a página pública — evento publicado retorna 200 pra qualquer
    // um. A checagem de dono acontece aqui, no frontend, antes de renderizar qualquer controle
    // administrativo (edição, publicar/cancelar, ingressos, pedidos, equipe). ROOT entra em
    // qualquer painel (mesmo padrão de bypass já usado no backend, ver EventService.requireOwnerOrRoot).
    if (eventResult.data.companyId !== authSession.companyId && authSession.role !== "ROOT") {
      setNotFound(true);
      return;
    }
    setEvent(eventResult.data);
    const ticketTypesResult = await listTicketTypesAuthed(id);
    if (ticketTypesResult.ok) setTicketTypes(ticketTypesResult.data);
    const companyResult = await getCompany(eventResult.data.companyId);
    if (companyResult.ok) setWalletLinked(!!companyResult.data.asaasWalletId);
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

  // EventForm e EventSettingsForm editam metades diferentes do mesmo EventFormInput — PUT
  // /events/{id} substitui o registro inteiro, então cada um completa a outra metade com o que já
  // está salvo (não editado naquele formulário).
  async function handleUpdateDetails(input: EventDetailsInput) {
    if (!event) return;
    await handleUpdate({
      ...input,
      refundCutoffHours: event.refundCutoffHours,
      holderNameChangeEnabled: event.holderNameChangeEnabled,
      holderNameChangeCutoffHours: event.holderNameChangeCutoffHours,
      endsAt: event.endsAt,
    });
  }

  async function handleUpdateSettings(input: EventSettingsInput) {
    if (!event || !event.ageRating) return;
    await handleUpdate({
      name: event.name,
      description: event.description,
      state: event.state,
      city: event.city,
      street: event.street,
      startsAt: event.startsAt,
      ageRating: event.ageRating,
      ...input,
    });
  }

  async function handleEndEvent() {
    setIsEnding(true);
    const result = await endEvent(id);
    setIsEnding(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setEvent(result.data);
    revalidateTagClient(`event:${id}`);
    revalidateTagClient("events");
    toast.success("Evento encerrado — o portão foi fechado.");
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
    toast.success("Evento enviado para aprovação — avisaremos quando for revisado.");
  }

  async function handleToggleGates() {
    if (!event) return;
    setIsTogglingGates(true);
    const result = event.gatesOpen ? await closeEventGates(id) : await openEventGates(id);
    setIsTogglingGates(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    setEvent(result.data);
    toast.success(result.data.gatesOpen ? "Portões abertos — a portaria já pode validar ingressos." : "Portões fechados.");
  }

  async function handleCloseSales() {
    const result = await closeEventSales(id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Vendas encerradas — nenhum novo ingresso pode ser reservado a partir de agora.");
  }

  async function handleCancel() {
    const result = await cancelEvent(id);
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
          <Badge
            variant={
              event.status === "PUBLISHED"
                ? "default"
                : event.status === "CANCELLED"
                  ? "destructive"
                  : event.status === "PENDING_REVIEW"
                    ? "outline"
                    : "secondary"
            }
          >
            {STATUS_LABEL[event.status]}
          </Badge>
          {event.endedAt && <Badge variant="secondary">Encerrado</Badge>}
          {event.ageRating && (
            <Badge className={AGE_RATING_COLORS[event.ageRating]}>{AGE_RATING_LABELS[event.ageRating]}</Badge>
          )}
        </div>
        <div className="flex gap-2">
          {event.status === "PUBLISHED" && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <Link href={`/painel/portaria/${event.id}`}>
                <QrCode className="size-4" />
                Portaria
              </Link>
            </Button>
          )}
          {event.status === "PUBLISHED" && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <Link href={`/eventos/${event.id}`} target="_blank">
                Ver página pública
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          )}
          {event.status === "DRAFT" && (
            <Button variant="outline" size="sm" asChild className="gap-1.5">
              <Link href={`/painel/eventos/${event.id}/preview`}>
                Ver como rascunho
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          )}
          {event.status === "DRAFT" && (
            <Button size="sm" onClick={handlePublish} disabled={isPublishing}>
              {isPublishing ? "Enviando..." : "Enviar para aprovação"}
            </Button>
          )}
          {event.status !== "CANCELLED" && (
            <TypeToConfirmDialog
              trigger={
                <Button variant="destructive" size="sm">
                  Cancelar evento
                </Button>
              }
              title="Cancelar este evento?"
              description="Isso estorna automaticamente todos os pedidos já pagos (o split com sua conta também é revertido) e cancela os pedidos ainda aguardando pagamento, de forma assíncrona. Essa ação não pode ser desfeita pelo painel."
              confirmPhrase="Cancelar evento"
              confirmLabel="Sim, cancelar evento"
              busyLabel="Cancelando..."
              onConfirm={handleCancel}
            />
          )}
        </div>
      </div>

      {event.status === "DRAFT" && walletLinked === false && (
        <Alert className="mb-6 border-2 border-destructive/60 bg-destructive/10" variant="destructive">
          <ShieldAlert className="size-5" />
          <AlertTitle className="text-base font-bold">Falta vincular conta de pagamento</AlertTitle>
          <AlertDescription className="text-destructive/90">
            Você não vai conseguir enviar este evento pra aprovação sem antes vincular o walletId da
            Asaas da sua empresa — sem isso, o dinheiro das vendas não teria pra onde ir. Vincule na{" "}
            <Link href="/painel" className="underline">
              Área da produtora
            </Link>
            .
          </AlertDescription>
        </Alert>
      )}

      {event.status === "DRAFT" && event.rejectionReason && (
        <Alert className="mb-6" variant="destructive">
          <ShieldAlert className="size-4" />
          <AlertTitle>Envio anterior rejeitado</AlertTitle>
          <AlertDescription>{event.rejectionReason}</AlertDescription>
        </Alert>
      )}

      {event.status === "PENDING_REVIEW" && (
        <Alert className="mb-6">
          <Lock className="size-4" />
          <AlertTitle>Aguardando revisão</AlertTitle>
          <AlertDescription>
            Seu evento foi enviado e está aguardando aprovação antes de aparecer no catálogo. Data/hora e
            ingressos/lotes ficam bloqueados pra edição enquanto isso.
          </AlertDescription>
        </Alert>
      )}

      {(event.status === "PUBLISHED" || event.status === "CANCELLED") && (
        <Alert className="mb-6">
          <Lock className="size-4" />
          <AlertTitle>Evento {event.status === "PUBLISHED" ? "publicado" : "cancelado"}</AlertTitle>
          <AlertDescription>
            Depois que o evento é publicado, não é mais possível editar a data/hora do evento nem criar
            ou alterar tipos de ingresso e lotes. Isso vale mesmo se você cancelar o evento em seguida.
          </AlertDescription>
        </Alert>
      )}

      {event.status === "PUBLISHED" && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Controle do evento</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            {event.endedAt ? (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Lock className="size-4 shrink-0" />
                Evento encerrado em {formatDateTime(event.endedAt)} — portão fechado permanentemente.
              </span>
            ) : (
              <>
                <Button
                  size="sm"
                  variant={event.gatesOpen ? "outline" : "default"}
                  className="gap-1.5"
                  onClick={handleToggleGates}
                  disabled={isTogglingGates}
                >
                  {event.gatesOpen ? <DoorClosed className="size-4" /> : <DoorOpen className="size-4" />}
                  {isTogglingGates ? "Aguarde..." : event.gatesOpen ? "Fechar portões" : "Abrir portões"}
                </Button>
                <span className="text-sm text-muted-foreground">
                  {event.gatesOpen
                    ? "Portões abertos — a portaria já pode validar ingressos."
                    : "Portões fechados — a portaria não consegue validar ingressos até você abrir."}
                </span>

                <div className="ml-auto flex gap-2">
                  <TypeToConfirmDialog
                    trigger={
                      <Button size="sm" variant="destructive">
                        Encerrar vendas
                      </Button>
                    }
                    title="Encerrar vendas deste evento?"
                    description="Nenhum ingresso novo poderá ser reservado a partir de agora, mesmo que ainda haja unidades disponíveis. Ingressos já comprados continuam válidos. Essa ação não pode ser desfeita pelo painel."
                    confirmPhrase="Encerrar vendas"
                    confirmLabel="Confirmar encerramento"
                    busyLabel="Encerrando..."
                    onConfirm={handleCloseSales}
                  />
                  <Button size="sm" variant="destructive" onClick={handleEndEvent} disabled={isEnding}>
                    {isEnding ? "Encerrando..." : "Encerrar evento"}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      <EventTabs
        value={activeTab}
        onValueChange={setActiveTab}
        tabs={[
          { value: "detalhes", label: "Detalhes" },
          { value: "estatisticas", label: "Estatísticas" },
          { value: "ingressos", label: "Ingressos" },
          { value: "compradores", label: "Compradores" },
          { value: "equipe", label: "Equipe" },
          { value: "cupons", label: "Cupons" },
          { value: "divulgadores", label: "Divulgadores" },
          { value: "configuracoes", label: "Configurações" },
        ]}
      >
        <TabsContent value="estatisticas">
          <EventStatsCard eventId={id} />
        </TabsContent>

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
                  ageRating: event.ageRating,
                }}
                onSubmit={handleUpdateDetails}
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

        <TabsContent value="cupons">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cupons de desconto</CardTitle>
            </CardHeader>
            <CardContent>
              <EventCouponsCard eventId={id} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="divulgadores">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Divulgadores</CardTitle>
            </CardHeader>
            <CardContent>
              <EventReferrersCard eventId={id} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="configuracoes">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configurações do evento</CardTitle>
            </CardHeader>
            <CardContent>
              <EventSettingsForm
                defaultValues={{
                  refundCutoffHours: event.refundCutoffHours,
                  holderNameChangeEnabled: event.holderNameChangeEnabled,
                  holderNameChangeCutoffHours: event.holderNameChangeCutoffHours,
                  endsAt: event.endsAt,
                }}
                onSubmit={handleUpdateSettings}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </EventTabs>
    </div>
  );
}
