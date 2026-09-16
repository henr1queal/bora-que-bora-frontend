"use client";

import { use, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CheckCircle2, Loader2, Search, XCircle, ScanLine, CircleStop } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { checkinTicket, listCheckinHistory, listDoorControlTickets, lookupTicketByCode } from "@/lib/api/core-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NotFoundState } from "@/components/not-found-state";
import { formatDateTime } from "@/lib/format";
import type { DoorControlTicketOutput, TicketCheckinHistoryOutput, TicketLookupOutput } from "@/lib/types";

const SCANNER_ELEMENT_ID = "qr-scanner-region";
// Depois de processar um código (sucesso ou erro), o mesmo QR físico costuma continuar no quadro
// da câmera por um tempo — sem isso, resumir o scanner re-detecta o MESMO código na hora e reabre
// a consulta dele de novo. É um cooldown por código específico, não um cooldown geral: outro
// código diferente nunca é afetado por isso.
const SAME_CODE_COOLDOWN_MS = 4000;

type PendingTicket = { code: string; data: TicketLookupOutput };
type LastResult = { ok: boolean; message: string };

const STATUS_LABEL: Record<DoorControlTicketOutput["status"], string> = {
  VALID: "Aguardando",
  USED: "Validado",
  CANCELLED: "Cancelado",
  TRANSFERRED: "Transferido",
};

// Cores fortes e inequívocas — a portaria é um ambiente tumultuado, sem tempo pra ler o texto do
// badge com calma. Na lista histórica (quem já passou), verde = validado com sucesso.
const DOOR_CONTROL_BADGE_CLASS: Record<DoorControlTicketOutput["status"], string> = {
  VALID: "gap-1 border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400",
  USED: "gap-1 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400",
  CANCELLED: "gap-1 border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400",
  TRANSFERRED: "gap-1 border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400",
};

// No resultado de um SCAN, "já usado" não é uma confirmação de sucesso — é um alerta de possível
// reentrada indevida (a pessoa já passou antes, ou alguém tentando repetir o mesmo QR/ingresso). Por
// isso aqui USED é âmbar (mesma cor de "aguardando"), não verde — o verde fica só pra "acabei de
// validar agora" (o card de `lastResult`, que já é verde forte à parte).
const SCAN_RESULT_BADGE_CLASS: Record<DoorControlTicketOutput["status"], string> = {
  VALID: "gap-1 border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400",
  USED: "gap-1 border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400",
  CANCELLED: "gap-1 border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400",
  TRANSFERRED: "gap-1 border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400",
};

/** Extrai o código do ingresso tanto de uma URL completa (https://.../t/<code>) quanto do código puro. */
function extractCode(scannedText: string): string {
  const match = scannedText.match(/\/t\/([a-zA-Z0-9]+)\/?$/);
  return match ? match[1] : scannedText.trim();
}

export default function PortariaEventoPage({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  const session = useRequireSession();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  // Guarda contra reprocessar enquanto uma consulta/confirmação já está em voo, E contra o scanner
  // continuar "vivo" (pausado, mas tecnicamente existente) entre o clique de parar e o cleanup.
  const processingRef = useRef(false);
  const lastHandledRef = useRef<{ code: string; at: number } | null>(null);
  const [cameraRequested, setCameraRequested] = useState(false);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [pendingTicket, setPendingTicket] = useState<PendingTicket | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<LastResult | null>(null);

  const [query, setQuery] = useState("");
  const [tickets, setTickets] = useState<DoorControlTicketOutput[] | null>(null);
  // undefined = ainda checando; true = dono/equipe deste evento; false = sem acesso (mostra 404).
  const [authorized, setAuthorized] = useState<boolean | undefined>(undefined);

  const [view, setView] = useState<"scan" | "history">("scan");
  const [historyQuery, setHistoryQuery] = useState("");
  const [history, setHistory] = useState<TicketCheckinHistoryOutput[] | null>(null);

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

  const loadHistory = useCallback(
    async (q?: string) => {
      const result = await listCheckinHistory(eventId, q);
      if (result.ok) setHistory(result.data);
    },
    [eventId]
  );

  useEffect(() => {
    if (view !== "history") return;
    const timeout = setTimeout(() => {
      loadHistory(historyQuery.trim() || undefined);
    }, 300);
    return () => clearTimeout(timeout);
  }, [view, historyQuery, loadHistory]);

  useEffect(() => {
    if (!session || authorized !== true || !cameraRequested) return;

    const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 250 },
        (decodedText) => {
          const code = extractCode(decodedText);
          const last = lastHandledRef.current;
          if (processingRef.current) return;
          if (last && last.code === code && Date.now() - last.at < SAME_CODE_COOLDOWN_MS) return;
          handleScan(code);
        },
        () => {
          // frame sem QR legível — esperado na maior parte do tempo, não é erro
        }
      )
      .then(() => setCameraStarted(true))
      .catch(() => setCameraStarted(false));

    return () => {
      scanner.stop().catch(() => {});
      scannerRef.current = null;
      setCameraStarted(false);
    };
  }, [session, authorized, cameraRequested]);

  /**
   * Só consulta — nunca chama checkin. Pausa a câmera de verdade (não só ignora novos frames)
   * enquanto o operador decide, então o mesmo QR nunca é revalidado sozinho, e a mensagem de
   * resultado nunca é sobrescrita por um scan seguinte no meio da leitura. Nunca lança: qualquer
   * falha vira lookupError (com botão pra tentar de novo), nunca deixa processingRef travado —
   * requisito crítico (a portaria não pode travar durante um evento ao vivo).
   */
  async function handleScan(code: string) {
    processingRef.current = true;
    lastHandledRef.current = { code, at: Date.now() };
    try {
      scannerRef.current?.pause(true);
    } catch {
      // câmera pode já não estar mais ativa — segue mesmo assim, processingRef já bloqueia reentrada
    }
    setLastResult(null);
    setIsLookingUp(true);
    try {
      const result = await lookupTicketByCode(code);
      if (result.ok) {
        setPendingTicket({ code, data: result.data });
      } else {
        setLookupError(result.message);
      }
    } catch {
      setLookupError("Erro inesperado ao consultar o ingresso — tente de novo.");
    } finally {
      setIsLookingUp(false);
    }
  }

  /** Limpa o estado pendente e retoma o scanner — chamado ao cancelar, ao descartar um erro, e depois de confirmar. */
  function resumeScanning() {
    setPendingTicket(null);
    setLookupError(null);
    processingRef.current = false;
    try {
      scannerRef.current?.resume();
    } catch {
      // se o resume falhar (ex: câmera parou nesse meio tempo), processingRef já foi liberado acima
      // — o operador ainda consegue usar o campo de código manual normalmente.
    }
  }

  async function handleConfirm() {
    if (!pendingTicket) return;
    setIsConfirming(true);
    try {
      const result = await checkinTicket(pendingTicket.code);
      setLastResult(
        result.ok ? { ok: true, message: "Entrada confirmada!" } : { ok: false, message: result.message }
      );
      if (result.ok) loadTickets(query.trim() || undefined);
    } catch {
      setLastResult({ ok: false, message: "Erro inesperado ao confirmar — tente de novo." });
    } finally {
      setIsConfirming(false);
      resumeScanning();
    }
  }

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    const code = manualCode.trim();
    if (!code || processingRef.current) return;
    setManualCode("");
    handleScan(code);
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
      <h1 className="mb-4 text-2xl font-bold tracking-tight">Validar ingresso</h1>

      <div className="mb-6 inline-flex rounded-lg border p-1">
        <Button
          size="sm"
          variant={view === "scan" ? "secondary" : "ghost"}
          onClick={() => setView("scan")}
        >
          Escanear
        </Button>
        <Button
          size="sm"
          variant={view === "history" ? "secondary" : "ghost"}
          onClick={() => setView("history")}
        >
          Histórico
        </Button>
      </div>

      {view === "history" ? (
        <div>
          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por titular ou comprador"
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {history === null ? (
            <p className="py-8 text-center text-muted-foreground">Carregando...</p>
          ) : history.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">Nenhuma validação encontrada.</p>
          ) : (
            <div className="space-y-2">
              {history.map((entry) => (
                <div key={entry.id} className="rounded-lg border px-3 py-2 text-sm">
                  <p className="font-medium">
                    {entry.holderName} <span className="text-muted-foreground">#{String(entry.sequenceInOrder).padStart(2, "0")}</span>
                  </p>
                  <p className="text-muted-foreground">
                    {entry.holderName !== entry.buyerName && <>comprado por {entry.buyerName} · </>}
                    validado em {formatDateTime(entry.usedAt)} · por {entry.validatedByName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
      {cameraRequested && (
        <div id={SCANNER_ELEMENT_ID} className="mb-4 overflow-hidden rounded-xl border bg-black/5" />
      )}

      <div className="mb-4">
        {!cameraRequested ? (
          <Button
            variant="outline"
            size="lg"
            className="h-14 w-full gap-2 text-base"
            onClick={() => setCameraRequested(true)}
          >
            <ScanLine className="size-5" />
            Iniciar leitura por câmera
          </Button>
        ) : cameraStarted ? (
          <Button
            variant="outline"
            size="lg"
            className="h-14 w-full gap-2 text-base"
            onClick={() => setCameraRequested(false)}
          >
            <CircleStop className="size-5" />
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
          disabled={isLookingUp || !!pendingTicket}
        />
        <Button type="submit" disabled={isLookingUp || !!pendingTicket || !manualCode.trim()}>
          {isLookingUp ? "Consultando..." : "Consultar"}
        </Button>
      </form>

      {isLookingUp && !pendingTicket && (
        <div className="mb-8 flex items-center gap-3 rounded-xl border p-6 text-muted-foreground">
          <Loader2 className="size-5 shrink-0 animate-spin" />
          <span>Consultando ingresso...</span>
        </div>
      )}

      {pendingTicket && (
        <div className="mb-8 rounded-xl border p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-lg font-semibold">
                {pendingTicket.data.holderName ?? pendingTicket.data.buyerName ?? "—"}
              </p>
              <p className="text-sm text-muted-foreground">
                {pendingTicket.data.ticketTypeName ?? "Ingresso"} · #
                {String(pendingTicket.data.sequenceInOrder).padStart(2, "0")} de {pendingTicket.data.totalInOrder}
              </p>
              {pendingTicket.data.holderName && pendingTicket.data.holderName !== pendingTicket.data.buyerName && (
                <p className="text-xs text-muted-foreground">comprado por {pendingTicket.data.buyerName}</p>
              )}
            </div>
            <Badge variant="outline" className={SCAN_RESULT_BADGE_CLASS[pendingTicket.data.status]}>
              {STATUS_LABEL[pendingTicket.data.status]}
            </Badge>
          </div>

          {pendingTicket.data.status === "VALID" ? (
            <div className="flex gap-2">
              <Button className="flex-1" onClick={handleConfirm} disabled={isConfirming}>
                {isConfirming ? "Confirmando..." : "Confirmar entrada"}
              </Button>
              <Button variant="outline" onClick={resumeScanning} disabled={isConfirming}>
                Cancelar
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {pendingTicket.data.status === "USED"
                  ? `Já validado${pendingTicket.data.usedAt ? " em " + formatDateTime(pendingTicket.data.usedAt) : ""}.`
                  : pendingTicket.data.status === "TRANSFERRED"
                    ? `Este ingresso foi transferido${pendingTicket.data.transferredAt ? " em " + formatDateTime(pendingTicket.data.transferredAt) : ""} para ${pendingTicket.data.holderName ?? "outra conta"} — peça o novo QR code.`
                    : "Ingresso cancelado — não é válido pra entrada."}
              </p>
              <Button variant="outline" onClick={resumeScanning}>
                Escanear outro
              </Button>
            </div>
          )}
        </div>
      )}

      {lookupError && !pendingTicket && (
        <div className="mb-8 flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-6 text-destructive">
          <span>{lookupError}</span>
          <Button variant="outline" size="sm" onClick={resumeScanning}>
            Tentar de novo
          </Button>
        </div>
      )}

      {lastResult && !pendingTicket && !lookupError && !isLookingUp && (
        <div
          className={`mb-8 flex items-center gap-3 rounded-xl border p-6 text-lg font-semibold ${
            lastResult.ok
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          {lastResult.ok ? (
            <CheckCircle2 className="size-8 shrink-0" />
          ) : (
            <XCircle className="size-8 shrink-0" />
          )}
          <span>{lastResult.message}</span>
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
              <Badge variant="outline" className={DOOR_CONTROL_BADGE_CLASS[ticket.status]}>
                {STATUS_LABEL[ticket.status]}
              </Badge>
            </div>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
