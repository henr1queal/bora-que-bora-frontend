"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, QrCode, AlertTriangle } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { CreateCompanyForm } from "@/components/producer/create-company-form";
import { EditCompanyProfileDialog } from "@/components/producer/edit-company-profile-dialog";
import { WalletAccountCard } from "@/components/producer/wallet-account-card";
import { getCompany, listCompanyEvents, listMyCompanyMemberships } from "@/lib/api/core-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateLong } from "@/lib/format";
import type { CompanyOutput, EventOutput, EventStatus, MyCompanyMembershipOutput } from "@/lib/types";

const EVENT_STATUS_VARIANT: Record<EventStatus, "default" | "secondary" | "destructive" | "outline"> = {
  DRAFT: "secondary",
  PENDING_REVIEW: "outline",
  PUBLISHED: "default",
  CANCELLED: "destructive",
};

const EVENT_STATUS_LABEL: Record<EventStatus, string> = {
  DRAFT: "Rascunho",
  PENDING_REVIEW: "Aguardando revisão",
  PUBLISHED: "Publicado",
  CANCELLED: "Cancelado",
};

export default function ProducerDashboardPage() {
  const session = useRequireSession();

  const [company, setCompany] = useState<CompanyOutput | null>(null);
  const [events, setEvents] = useState<EventOutput[] | null>(null);
  const [memberships, setMemberships] = useState<MyCompanyMembershipOutput[] | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    if (session.companyId) {
      const [companyResult, eventsResult, membershipsResult] = await Promise.all([
        getCompany(session.companyId),
        listCompanyEvents(session.companyId),
        listMyCompanyMemberships(),
      ]);
      if (companyResult.ok) setCompany(companyResult.data);
      if (eventsResult.ok) setEvents(eventsResult.data.content);
      if (membershipsResult.ok) setMemberships(membershipsResult.data);
    } else {
      const result = await listMyCompanyMemberships();
      if (result.ok) setMemberships(result.data);
    }
    setLoading(false);
  }, [session]);

  useEffect(() => {
    load();
  }, [load]);

  if (!session) return <AuthRedirecting />;

  if (!session.companyId) {
    if (loading && memberships === null) {
      return (
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (memberships && memberships.length > 0) {
      return (
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="mb-3 text-2xl font-bold tracking-tight">Você faz parte da equipe de</h1>
          <ul className="mb-6 space-y-1 text-muted-foreground">
            {memberships.map((m) => (
              <li key={m.companyId}>{m.companyName}</li>
            ))}
          </ul>
          <Button asChild size="lg" className="gap-1.5">
            <Link href="/painel/portaria">
              <QrCode className="size-4" />
              Validar ingressos
            </Link>
          </Button>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Área da produtora</h1>
        <CreateCompanyForm />
      </div>
    );
  }

  if (loading && !company) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Área da produtora</h1>

      {company && !company.asaasWalletId && (
        <Alert
          variant="destructive"
          className="mb-6 border-2 border-destructive/60 bg-destructive/10 shadow-sm"
        >
          <AlertTriangle className="size-5" />
          <AlertTitle className="text-base font-bold">Você ainda não pode vender ingressos</AlertTitle>
          <AlertDescription className="text-destructive/90">
            Sem uma conta de pagamento (walletId da Asaas) vinculada, nenhum evento pode ser publicado —
            o dinheiro das vendas não teria pra onde ir. Vincule agora, logo abaixo, antes de criar
            qualquer evento.
          </AlertDescription>
        </Alert>
      )}

      {company && (
        <Card className="mb-6">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <CardTitle className="text-base">{company.name}</CardTitle>
            <EditCompanyProfileDialog company={company} onChanged={() => load()} />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-muted-foreground">
              <p>{company.contactEmail}</p>
              <p>{company.contactPhone}</p>
            </div>
            <WalletAccountCard company={company} onChanged={() => load()} />
          </CardContent>
        </Card>
      )}

      {memberships && memberships.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Você também faz parte da equipe de</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <ul className="space-y-1 text-sm text-muted-foreground">
              {memberships.map((m) => (
                <li key={m.companyId}>{m.companyName}</li>
              ))}
            </ul>
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link href="/painel/portaria">
                <QrCode className="size-4" />
                Validar ingressos
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Meus eventos</h2>
        <Button asChild size="sm" className="gap-1.5">
          <Link href="/painel/eventos/novo">
            <Plus className="size-4" />
            Criar evento
          </Link>
        </Button>
      </div>

      {!events || events.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center text-muted-foreground">
          Você ainda não criou nenhum evento.
        </div>
      ) : (
        <div className="space-y-2">
          {events.map((event) => (
            <Link
              key={event.id}
              href={`/painel/eventos/${event.id}`}
              className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div>
                <p className="font-medium">{event.name}</p>
                <p className="text-sm capitalize text-muted-foreground">
                  {formatDateLong(event.startsAt)} · {event.city}/{event.state}
                </p>
              </div>
              <div className="flex gap-1.5">
                <Badge variant={EVENT_STATUS_VARIANT[event.status]}>{EVENT_STATUS_LABEL[event.status]}</Badge>
                {event.endedAt && <Badge variant="secondary">Encerrado</Badge>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
