"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function ReservationCountdown({
  expiresAt,
  onExpire,
}: {
  expiresAt: string;
  onExpire?: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState(() => new Date(expiresAt).getTime() - Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setRemainingMs(new Date(expiresAt).getTime() - Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  useEffect(() => {
    if (remainingMs <= 0) onExpire?.();
  }, [remainingMs, onExpire]);

  const expired = remainingMs <= 0;
  const low = remainingMs > 0 && remainingMs < 60_000;

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
        expired
          ? "border-destructive/40 bg-destructive/10 text-destructive"
          : low
            ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
            : "border-primary/30 bg-primary/5 text-primary"
      }`}
    >
      <Clock className="size-4 shrink-0" />
      {expired ? (
        <span>Sua reserva expirou — os ingressos foram liberados.</span>
      ) : (
        <span>
          Você tem <strong className="tabular-nums">{formatRemaining(remainingMs)}</strong> para concluir a
          compra antes do ingresso ser liberado.
        </span>
      )}
    </div>
  );
}
