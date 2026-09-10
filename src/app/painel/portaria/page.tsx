"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Camera, CheckCircle2, XCircle } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { checkinTicket } from "@/lib/api/core-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SCANNER_ELEMENT_ID = "qr-scanner-region";
const RESCAN_COOLDOWN_MS = 1500;

type CheckinResult = { ok: boolean; message: string };

/** Extrai o código do ingresso tanto de uma URL completa (https://.../t/<code>) quanto do código puro. */
function extractCode(scannedText: string): string {
  const match = scannedText.match(/\/t\/([a-zA-Z0-9]+)\/?$/);
  return match ? match[1] : scannedText.trim();
}

export default function PortariaPage() {
  const session = useRequireSession();
  const processingRef = useRef(false);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<CheckinResult | null>(null);

  useEffect(() => {
    if (!session) return;

    const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 250 },
        (decodedText) => {
          if (processingRef.current) return;
          processingRef.current = true;
          runCheckin(extractCode(decodedText)).finally(() => {
            setTimeout(() => {
              processingRef.current = false;
            }, RESCAN_COOLDOWN_MS);
          });
        },
        () => {
          // frame sem QR legível — esperado na maior parte do tempo, não é erro
        }
      )
      .then(() => setCameraStarted(true))
      .catch(() => setCameraStarted(false));

    return () => {
      scanner.stop().catch(() => {});
    };
  }, [session]);

  async function runCheckin(code: string) {
    if (!code) return;
    setIsChecking(true);
    const apiResult = await checkinTicket(code);
    setIsChecking(false);
    setResult(apiResult.ok ? { ok: true, message: "Ingresso válido!" } : { ok: false, message: apiResult.message });
  }

  async function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    const code = manualCode.trim();
    setManualCode("");
    await runCheckin(code);
  }

  if (!session) return <AuthRedirecting />;

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Validar ingresso</h1>

      <div id={SCANNER_ELEMENT_ID} className="mb-4 overflow-hidden rounded-xl border bg-black/5" />

      {!cameraStarted && (
        <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Camera className="size-4 shrink-0" />
          Câmera indisponível (ou permissão negada) — digite o código manualmente abaixo.
        </p>
      )}

      <form onSubmit={handleManualSubmit} className="mb-6 flex gap-2">
        <Input
          placeholder="Código do ingresso"
          value={manualCode}
          onChange={(e) => setManualCode(e.target.value)}
        />
        <Button type="submit" disabled={isChecking || !manualCode.trim()}>
          Validar
        </Button>
      </form>

      {result && (
        <div
          className={`flex items-center gap-3 rounded-xl border p-6 text-lg font-semibold ${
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
    </div>
  );
}
