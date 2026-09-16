"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, PartyPopper } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { acceptTicketTransfer, getTicketTransferDetails } from "@/lib/api/core-client";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { TicketTransferDetailsOutput } from "@/lib/types";

export default function TicketTransferAcceptPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const { session, isHydrated } = useAuth();

  const [details, setDetails] = useState<TicketTransferDetailsOutput | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    getTicketTransferDetails(token).then((result) => {
      if (!result.ok) {
        setLoadError(result.message);
        return;
      }
      setDetails(result.data);
    });
  }, [token]);

  async function handleAccept() {
    setIsAccepting(true);
    const result = await acceptTicketTransfer(token);
    setIsAccepting(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Ingresso aceito! Ele já é seu.");
    router.push("/pedidos");
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-destructive">{loadError}</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/">Voltar ao catálogo</Link>
        </Button>
      </div>
    );
  }

  if (!details || !isHydrated) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const redirectTarget = `/ingressos/transferencia/${token}`;
  const emailMismatch = !!session && session.email.toLowerCase() !== details.recipientEmail.toLowerCase();

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <PartyPopper className="size-5 text-primary" />
            Você recebeu um ingresso
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p>
              Evento: <span className="font-medium text-foreground">{details.eventName ?? "—"}</span>
            </p>
            {details.ticketTypeName && (
              <p>
                Tipo de ingresso: <span className="font-medium text-foreground">{details.ticketTypeName}</span>
              </p>
            )}
            <p>
              Convite enviado para: <span className="font-medium text-foreground">{details.recipientEmail}</span>
            </p>
          </div>

          {details.status !== "PENDING" && (
            <Alert variant="destructive">
              <AlertTitle>Este convite não está mais disponível</AlertTitle>
              <AlertDescription>
                {details.status === "ACCEPTED"
                  ? "Este convite já foi aceito anteriormente."
                  : details.status === "CANCELLED"
                    ? "Quem transferiu cancelou este convite."
                    : "Este convite expirou."}
              </AlertDescription>
            </Alert>
          )}

          {details.status === "PENDING" && details.expired && (
            <Alert variant="destructive">
              <AlertTitle>Convite expirado</AlertTitle>
              <AlertDescription>Peça pra quem transferiu criar um novo convite.</AlertDescription>
            </Alert>
          )}

          {details.status === "PENDING" && !details.expired && !details.canAccept && (
            <Alert variant="destructive">
              <AlertTitle>Ingresso não está mais disponível</AlertTitle>
              <AlertDescription>
                Este ingresso já foi usado, cancelado ou transferido por outro caminho.
              </AlertDescription>
            </Alert>
          )}

          {details.canAccept && !session && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {details.recipientHasAccount
                  ? "Entre na sua conta com este e-mail pra aceitar."
                  : "Crie uma conta com este e-mail pra aceitar — é rápido."}
              </p>
              <div className="flex gap-2">
                {details.recipientHasAccount ? (
                  <Button asChild className="flex-1">
                    <Link href={`/entrar?redirect=${encodeURIComponent(redirectTarget)}`}>Entrar</Link>
                  </Button>
                ) : (
                  <Button asChild className="flex-1">
                    <Link
                      href={`/cadastro?redirect=${encodeURIComponent(redirectTarget)}&email=${encodeURIComponent(details.recipientEmail)}`}
                    >
                      Criar conta
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          {details.canAccept && session && emailMismatch && (
            <Alert variant="destructive">
              <AlertTitle>Conta diferente do convite</AlertTitle>
              <AlertDescription>
                Você está logado como {session.email}, mas este convite foi enviado para{" "}
                {details.recipientEmail}. Entre com a conta certa pra aceitar.
              </AlertDescription>
            </Alert>
          )}

          {details.canAccept && session && !emailMismatch && (
            <Button className="w-full" onClick={handleAccept} disabled={isAccepting}>
              {isAccepting ? "Aceitando..." : "Aceitar ingresso"}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
