"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, ShieldAlert, DoorOpen, DoorClosed, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { NotFoundState } from "@/components/not-found-state";
import { TypeToConfirmDialog } from "@/components/type-to-confirm-dialog";
import {
  approveEvent,
  banUser,
  closeEventGates,
  closeEventSales,
  listPendingEvents,
  listUsersAdmin,
  openEventGates,
  rejectEvent,
  searchEventsAdmin,
  unbanUser,
} from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";
import type { EventOutput, UserAdminOutput } from "@/lib/types";

export default function AdminPage() {
  const session = useRequireSession();
  const { session: authSession } = useAuth();

  if (!session) return <AuthRedirecting />;
  if (authSession && authSession.role !== "ROOT") {
    return <NotFoundState backHref="/" backLabel="Voltar ao início" />;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 flex items-center gap-2 text-2xl font-bold tracking-tight">
        <ShieldAlert className="size-6" />
        Painel administrativo
      </h1>

      <Tabs defaultValue="eventos">
        <TabsList className="mb-6">
          <TabsTrigger value="eventos">Eventos pendentes</TabsTrigger>
          <TabsTrigger value="publicados">Eventos publicados</TabsTrigger>
          <TabsTrigger value="usuarios">Usuários</TabsTrigger>
        </TabsList>

        <TabsContent value="eventos">
          <PendingEvents />
        </TabsContent>

        <TabsContent value="publicados">
          <PublishedEvents />
        </TabsContent>

        <TabsContent value="usuarios">
          <Users />
        </TabsContent>
      </Tabs>

      <Link href="/admin/faturamento" className="mt-8 inline-block text-xs text-muted-foreground underline">
        ver números da plataforma
      </Link>
    </div>
  );
}

function PendingEvents() {
  const [events, setEvents] = useState<EventOutput[] | null>(null);
  const [rejecting, setRejecting] = useState<EventOutput | null>(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const load = useCallback(async () => {
    const result = await listPendingEvents(0, 50);
    if (result.ok) setEvents(result.data.content);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleApprove(id: string) {
    const result = await approveEvent(id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Evento aprovado e publicado.");
    load();
  }

  async function handleReject() {
    if (!rejecting || !reason.trim()) return;
    setIsSubmitting(true);
    const result = await rejectEvent(rejecting.id, reason.trim());
    setIsSubmitting(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Evento rejeitado — voltou pra rascunho da produtora.");
    setRejecting(null);
    setReason("");
    load();
  }

  if (events === null) {
    return <Loader2 className="size-5 animate-spin text-muted-foreground" />;
  }

  if (events.length === 0) {
    return <p className="py-8 text-center text-muted-foreground">Nenhum evento aguardando revisão.</p>;
  }

  return (
    <>
      <div className="space-y-3">
        {events.map((event) => (
          <Card key={event.id}>
            <CardHeader>
              <CardTitle className="text-base">{event.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {event.city}/{event.state} · {formatDateTime(event.startsAt)}
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => handleApprove(event.id)}>
                  Aprovar
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setRejecting(event)}>
                  Rejeitar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!rejecting} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar &ldquo;{rejecting?.name}&rdquo;</DialogTitle>
          </DialogHeader>
          <Textarea
            placeholder="Explique o motivo — a produtora vai ver isso e pode corrigir e reenviar."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
          />
          <DialogFooter>
            <Button variant="destructive" onClick={handleReject} disabled={isSubmitting || !reason.trim()}>
              {isSubmitting ? "Rejeitando..." : "Confirmar rejeição"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Users() {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserAdminOutput[] | null>(null);

  const load = useCallback(async (q: string) => {
    const result = await listUsersAdmin(q || undefined, 0, 50);
    if (result.ok) setUsers(result.data.content);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => load(query.trim()), 300);
    return () => clearTimeout(timeout);
  }, [query, load]);

  async function handleBan(user: UserAdminOutput) {
    const result = await banUser(user.id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(`${user.name} banido(a).`);
    load(query.trim());
  }

  async function handleUnban(user: UserAdminOutput) {
    const result = await unbanUser(user.id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(`${user.name} reativado(a).`);
    load(query.trim());
  }

  return (
    <div className="space-y-4">
      <Input
        placeholder="Buscar por nome ou e-mail"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {users === null ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      ) : users.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Nenhum usuário encontrado.</p>
      ) : (
        <div className="space-y-2">
          {users.map((user) => (
            <div key={user.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <div>
                <p className="font-medium">
                  {user.name} {user.role === "ROOT" && <Badge variant="secondary">ROOT</Badge>}
                </p>
                <p className="text-muted-foreground">{user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={user.status === "BANNED" ? "destructive" : "default"}>
                  {user.status === "BANNED" ? "Banido" : "Ativo"}
                </Badge>
                {user.role !== "ROOT" && (
                  user.status === "BANNED" ? (
                    <Button size="sm" variant="outline" onClick={() => handleUnban(user)}>
                      Desbanir
                    </Button>
                  ) : (
                    <Button size="sm" variant="destructive" onClick={() => handleBan(user)}>
                      Banir
                    </Button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PublishedEvents() {
  const [query, setQuery] = useState("");
  const [events, setEvents] = useState<EventOutput[] | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(async (q: string) => {
    const result = await searchEventsAdmin("PUBLISHED", q || undefined, 0, 50);
    if (result.ok) setEvents(result.data.content);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => load(query.trim()), 300);
    return () => clearTimeout(timeout);
  }, [query, load]);

  async function handleToggleGates(event: EventOutput) {
    setTogglingId(event.id);
    const result = event.gatesOpen ? await closeEventGates(event.id) : await openEventGates(event.id);
    setTogglingId(null);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(result.data.gatesOpen ? "Portões abertos." : "Portões fechados.");
    load(query.trim());
  }

  async function handleCloseSales(event: EventOutput) {
    const result = await closeEventSales(event.id);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success(`Vendas de "${event.name}" encerradas.`);
  }

  return (
    <div className="space-y-4">
      <Input
        placeholder="Buscar evento publicado por nome"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {events === null ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      ) : events.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Nenhum evento encontrado.</p>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <div key={event.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
              <div>
                <p className="font-medium">{event.name}</p>
                <p className="text-muted-foreground">
                  {event.city}/{event.state} · {formatDateTime(event.startsAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" className="gap-1.5" asChild>
                  <Link href={`/painel/eventos/${event.id}`}>
                    <LayoutDashboard className="size-4" />
                    Ver painel
                  </Link>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5"
                  onClick={() => handleToggleGates(event)}
                  disabled={togglingId === event.id}
                >
                  {event.gatesOpen ? <DoorClosed className="size-4" /> : <DoorOpen className="size-4" />}
                  {event.gatesOpen ? "Fechar portões" : "Abrir portões"}
                </Button>
                <TypeToConfirmDialog
                  trigger={
                    <Button size="sm" variant="destructive">
                      Encerrar vendas
                    </Button>
                  }
                  title={`Encerrar vendas de "${event.name}"?`}
                  description="Nenhum ingresso novo poderá ser reservado a partir de agora, mesmo que ainda haja unidades disponíveis. Essa ação não pode ser desfeita."
                  confirmPhrase="Encerrar vendas"
                  confirmLabel="Confirmar encerramento"
                  busyLabel="Encerrando..."
                  onConfirm={() => handleCloseSales(event)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
