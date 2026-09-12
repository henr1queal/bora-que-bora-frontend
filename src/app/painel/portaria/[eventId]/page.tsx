"use client";

import { use, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CheckCircle2, Loader2, Search, XCircle, ScanLine, CircleStop } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { checkinTicket, listDoorControlTickets } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NotFoundState } from "@/components/not-found-state";
import { formatDateTime } from "@/lib/format";
import type { DoorControlTicketOutput } from "@/lib/types";

const SCANNER_ELEMENT_ID = "qr-scanner-region";
const RESCAN_COOLDOWN_MS = 1500;

type CheckinResult = { ok: boolean; message: string };

const STATUS_LABEL: Record<DoorControlTicketOutput["status"], string> = {
  VALID: "Aguardando",
  USED: "Validado",
  CANCELLED: "Cancelado",
};

const STATUS_VARIANT: Record<DoorControlTicketOutput["status"], "default" | "secondary" | "destructive"> = {
  VALID: "secondary",
  USED: "default",
  CANCELLED: "destructive",
};

/** Extrai o código do ingresso tanto de uma URL completa (https://.../t/<code>) quanto do código puro. */
function extractCode(scannedText: string): string {
  const match = scannedText.match(/\/t\/([a-zA-Z0-9]+)\/?$/);
  return match ? match[1] : scannedText.trim();
}

export default function PortariaEventoPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  const session = useRequireSession();
  const processingRef = useRef(false);
  const [cameraRequested, setCameraRequested] = useState(false);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<CheckinResult | null>(null);

  const [query, setQuery] = useState("");
  const [tickets, setTickets] = useState<DoorControlTicketOutput[] | null>(null);
  // undefined = ainda checando; true = dono/equipe deste evento; false = sem acesso (mostra 404).
  const [authorized, setAuthorized] = useState<boolean | undefined>(undefined);

  const loadTickets = useCallback(
    async (q?: string) => {
      const apiResult = await listDoorControlTickets(eventId, q);
      if (apiResult.ok) {
        setTickets(apiResult.data);
        setAuthorized(true);
      } else if (apiResult.status === 404) {
        setAuthorized(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadTickets(query.trim() || undefined);
    }, 300);
    return () => clearTimeout(timeout);
  }, [query, loadTickets]);

  useEffect(() => {
    if (!session || authorized !== true || !cameraRequested) return;

    const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 250 },
        (decodedText) => {
          // Ignora novas leituras enquanto uma validação já está em andamento — evita empilhar.
          if (processingRef.current) return;
          processingRef.current = true;
          performCheckin(extractCode(decodedText));
        },
        () => {
          // frame sem QR legível — esperado na maior parte do tempo, não é erro
        }
      )
      .then(() => setCameraStarted(true))
      .catch(() => setCameraStarted(false));

    return () => {
      scanner.stop().catch(() => {});
      setCameraStarted(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, authorized, cameraRequested]);

  async function performCheckin(code: string) {
    setIsChecking(true);
    const apiResult = await checkinTicket(code);
    setIsChecking(false);
    setResult(apiResult.ok ? { ok: true, message: "Ingresso válido!" } : { ok: false, message: apiResult.message });
    if (apiResult.ok) loadTickets(query.trim() || undefined);
    setTimeout(() => {
      processingRef.current = false;
    }, RESCAN_COOLDOWN_MS);
  }

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    const code = manualCode.trim();
    if (!code || processingRef.current) return;
    setManualCode("");
    processingRef.current = true;
    performCheckin(code);
  }

  if (!session) return <AuthRedirecting />;

  if (authorized === undefined) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (authorized === false) {
    return <NotFoundState backHref="/painel/portaria" backLabel="Voltar pra portaria" />;
  }

  const validatedCount = tickets?.filter((t) => t.status === "USED").length ?? 0;
  const totalCount = tickets?.length ?? 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Validar ingresso</h1>

      {cameraRequested && (
        <div id={SCANNER_ELEMENT_ID} className="mb-4 overflow-hidden rounded-xl border bg-black/5" />
      )}

      <div className="mb-4">
        {!cameraRequested ? (
          <Button variant="outline" className="gap-1.5" onClick={() => setCameraRequested(true)}>
            <ScanLine className="size-4" />
            Iniciar leitura por câmera
          </Button>
        ) : cameraStarted ? (
          <Button variant="outline" className="gap-1.5" onClick={() => setCameraRequested(false)}>
            <CircleStop className="size-4" />
            Parar câmera
          </Button>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Camera className="size-4 shrink-0" />
            Câmera indisponível (ou permissão negada) — digite o código manualmente abaixo.
          </p>
        )}
      </div>

      <form onSubmit={handleManualSubmit} className="mb-6 flex gap-2">
        <Input
          placeholder="Código do ingresso"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
          disabled={isChecking}
        />
        <Button type="submit" disabled={isChecking || !manualCode.trim()}>
          {isChecking ? "Validando..." : "Validar"}
        </Button>
      </form>

      {result && (
        <div
          className={`mb-8 flex items-center gap-3 rounded-xl border p-6 text-lg font-semibold ${
            result.ok
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          {result.ok ? (
            <CheckCircle2 className="size-8 shrink-0" />
          ) : (
            <XCircle className="size-8 shrink-0" />
          )}
          <span>{result.message}</span>
        </div>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Controle de portaria</h2>
        <span className="text-sm text-muted-foreground">
          {validatedCount} de {totalCount} já validados
        </span>
      </div>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nome ou CPF"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {tickets === null ? (
        <p className="py-8 text-center text-muted-foreground">Carregando...</p>
      ) : tickets.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Nenhum ingresso encontrado.</p>
      ) : (
        <div className="space-y-2">
          {tickets.map((ticket) => (
            <div key={ticket.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
              <div>
                <p className="font-medium">
                  {ticket.holderName ?? ticket.buyerName}{" "}
                  <span className="text-muted-foreground">
                    #{String(ticket.sequenceInOrder).padStart(2, "0")}
                  </span>
                </p>
                <p className="text-muted-foreground">
                  {ticket.buyerCpfCnpj ?? "CPF não informado"}
                  {ticket.holderName && ticket.holderName !== ticket.buyerName && (
                    <> · comprado por {ticket.buyerName}</>
                  )}
                  {ticket.usedAt && <> · validado em {formatDateTime(ticket.usedAt)}</>}
                </p>
              </div>
              <Badge variant={STATUS_VARIANT[ticket.status]}>{STATUS_LABEL[ticket.status]}</Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
