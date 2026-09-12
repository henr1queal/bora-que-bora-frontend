"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, ExternalLink, PartyPopper } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { listMyOrders } from "@/lib/api/core-client";
import { paymentQueue } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import type { OrderOutput } from "@/lib/types";

const POLL_INTERVAL_MS = 2500;
const MAX_ATTEMPTS = 48; // ~2 minutos por pedido

export default function ProcessingPage() {
  const session = useRequireSession();

  const [queue, setQueue] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState<OrderOutput | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const attempts = useRef(0);

  useEffect(() => {
    setQueue(paymentQueue.read() ?? []);
  }, []);

  const reservationId = queue?.[index];

  useEffect(() => {
    if (!session || !reservationId) return;

    let cancelled = false;
    setOrder(null);
    setGaveUp(false);
    attempts.current = 0;

    async function poll() {
      const result = await listMyOrders(0, 20);
      if (cancelled) return;

      if (result.ok) {
        const found = result.data.content.find((o) => o.reservationId === reservationId);
        if (found) {
          setOrder(found);
          if (found.status !== "PENDING") return; // chegou a um status final — para de pollar esse item
        }
      }

      attempts.current += 1;
      if (attempts.current >= MAX_ATTEMPTS) setGaveUp(true);
    }

    poll();
    const interval = setInterval(() => {
      if (!cancelled) poll();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [session, reservationId]);

  // Assim que o pedido atual sai de PENDING (pago/falhou), segue sozinho pro próximo da fila
  // depois de um instante — dá tempo do comprador ver o resultado antes de trocar de tela.
  useEffect(() => {
    if (!order || order.status === "PENDING") return;
    const timeout = setTimeout(() => {
      setIndex((i) => {
        const next = i + 1;
        if (queue && next >= queue.length) paymentQueue.clear();
        return next;
      });
    }, 1500);
    return () => clearTimeout(timeout);
  }, [order, queue]);

  // Só o último pedido da fila redireciona sozinho: a Asaas manda o navegador de volta pra
  // /pedidos/retorno (fora desta página), então redirecionar um pedido do meio da fila perderia o
  // avanço automático pros pedidos seguintes — esses continuam abrindo em nova aba.
  const isLastInQueue = !queue || index + 1 >= queue.length;
  const autoRedirected = useRef<string | null>(null);

  useEffect(() => {
    if (!isLastInQueue || !order?.paymentUrl) return;
    if (autoRedirected.current === order.paymentUrl) return;
    autoRedirected.current = order.paymentUrl;
    window.location.href = order.paymentUrl;
  }, [isLastInQueue, order?.paymentUrl]);

  function advance() {
    setIndex((i) => {
      const next = i + 1;
      if (queue && next >= queue.length) paymentQueue.clear();
      return next;
    });
  }

  if (!session) return <AuthRedirecting />;

  if (!queue) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (queue.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-destructive">Não encontramos nenhum pagamento pendente.</p>
        <Button asChild className="mt-4">
          <Link href="/pedidos">Ver meus pedidos</Link>
        </Button>
      </div>
    );
  }

  if (index >= queue.length) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <PartyPopper className="mx-auto mb-4 size-10 text-primary" />
        <p className="text-lg font-semibold">Pedido(s) enviado(s) para pagamento!</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Acompanhe a confirmação em Meus pedidos — o status muda pra &ldquo;Pago&rdquo; assim que a
          Asaas confirmar.
        </p>
        <Button asChild className="mt-4">
          <Link href="/pedidos">Ver meus pedidos</Link>
        </Button>
      </div>
    );
  }

  const stepLabel = queue.length > 1 ? `Pedido ${index + 1} de ${queue.length}` : null;

  if (order && order.status !== "PENDING") {
    const paid = order.status === "PAID";
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {stepLabel && <p className="mb-2 text-sm font-medium text-muted-foreground">{stepLabel}</p>}
        <p className={paid ? "text-lg font-semibold text-emerald-600 dark:text-emerald-400" : "text-lg font-semibold text-destructive"}>
          {paid ? "Pagamento confirmado!" : "Este pagamento não foi concluído."}
        </p>
        <Loader2 className="mx-auto mt-4 size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (order?.status === "PENDING" && order.paymentUrl) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {stepLabel && <p className="mb-2 text-sm font-medium text-muted-foreground">{stepLabel}</p>}
        <Loader2 className="mx-auto mb-4 size-8 animate-spin text-primary" />
        <p className="font-medium">Pronto para pagamento</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {isLastInQueue
            ? "Redirecionando você para o pagamento..."
            : "Abra o link abaixo pra pagar. Assim que confirmarmos, seguimos automaticamente pro próximo pedido."}
        </p>
        <Button asChild className="mt-4 gap-2 bg-cta text-cta-foreground hover:bg-cta/90">
          <a href={order.paymentUrl} target={isLastInQueue ? undefined : "_blank"} rel="noopener noreferrer">
            Ir para o pagamento
            <ExternalLink className="size-4" />
          </a>
        </Button>
        <div>
          <Button variant="link" className="mt-2 text-muted-foreground" onClick={advance}>
            Já paguei, continuar
          </Button>
        </div>
      </div>
    );
  }

  if (gaveUp) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {stepLabel && <p className="mb-2 text-sm font-medium text-muted-foreground">{stepLabel}</p>}
        <p className="font-medium">Isso está demorando mais que o esperado.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Seu pedido pode ainda estar sendo processado. Confira em Meus pedidos daqui a pouco.
        </p>
        <Button asChild className="mt-4">
          <Link href="/pedidos">Ver meus pedidos</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {stepLabel && <p className="mb-2 text-sm font-medium text-muted-foreground">{stepLabel}</p>}
      <Loader2 className="mx-auto mb-4 size-8 animate-spin text-primary" />
      <p className="font-medium">Confirmando sua reserva...</p>
      <p className="mt-2 text-sm text-muted-foreground">Isso costuma ser rápido. Não feche esta página.</p>
    </div>
  );
}
