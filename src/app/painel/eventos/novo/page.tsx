"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-context";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { EventForm } from "@/components/producer/event-form";
import type { EventDetailsInput } from "@/components/producer/event-form";
import { createEvent } from "@/lib/api/core-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewEventPage() {
  const session = useRequireSession();
  const { session: authSession } = useAuth();
  const router = useRouter();

  if (!session) return <AuthRedirecting />;

  if (!authSession?.companyId) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-muted-foreground">
        Você precisa criar sua empresa antes de criar um evento.
      </div>
    );
  }

  async function handleSubmit(input: EventDetailsInput) {
    // Políticas de estorno/titularidade e encerramento automático usam o mesmo padrão do backend
    // (Event.java) — quem quiser algo diferente do default ajusta depois na aba "Configurações".
    const result = await createEvent({
      ...input,
      refundCutoffHours: 48,
      holderNameChangeEnabled: true,
      holderNameChangeCutoffHours: null,
      endsAt: null,
    });
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Evento criado como rascunho.");
    router.push(`/painel/eventos/${result.data.id}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Criar evento</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Detalhes</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm onSubmit={handleSubmit} submitLabel="Criar evento" />
        </CardContent>
      </Card>
    </div>
  );
}
