"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, ExternalLink, PartyPopper } from "lucide-react";
import { useRequireSession } from "@/components/auth/require-session";
import { AuthRedirecting } from "@/components/auth/auth-redirecting";
import { OrderTicketsList } from "@/components/order-tickets-list";
import { MultiOrderProgress } from "@/components/multi-order-progress";
import { paymentQueue } from "@/lib/cart";
import { rememberCheckoutOrders } from "@/lib/checkout-return";
import { formatCurrencyBRL } from "@/lib/format";
import { useOrderSettlement } from "@/hooks/use-order-settlement";
import { Button } from "@/components/ui/button";

const TERMINAL_PHASES = new Set(["paid", "settled-unpaid", "timed-out"]);

export default function ProcessingPage() {
  const session = useRequireSession();

  const [queue, setQueue] = useState<string[] | null>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setQueue(paymentQueue.read() ?? []);
  }, []);

  const reservationId = queue?.[index];
  const { order, phase } = useOrderSettlement(reservationId, !!session);

  // Guarda os pedidos desta compra assim que cada um resolve (id conhecido), pra "Meus pedidos"
  // destacá-los quando o comprador voltar do checkout da Asaas — ver src/lib/checkout-return.ts.
  const collectedOrderIds = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!order?.id || collectedOrderIds.current.has(order.id)) return;
    collectedOrderIds.current.add(order.id);
    rememberCheckoutOrders(Array.from(collectedOrderIds.current));
  }, [order?.id]);

  // Assim que o pedido atual chega num status terminal (pago, não confirmado, ou demorou demais),
  // segue sozinho pro próximo da fila depois de um instante — dá tempo do comprador ver o
  // resultado antes de trocar de tela. "uncertain" NÃO é terminal — ainda pode virar PAID.
  useEffect(() => {
    if (!TERMINAL_PHASES.has(phase)) return;
    const timeout = setTimeout(() => {
      setIndex((i) => {
        const next = i + 1;
        if (queue && next >= queue.length) paymentQueue.clear();
        return next;
      });
    }, 1500);
    return () => clearTimeout(timeout);
  }, [phase, queue]);

  // Só o último pedido da fila redireciona sozinho: a Asaas manda o navegador de volta pra
  // /pedidos (fora desta página — ver CheckoutReturnController no worker-bookings), então
  // redirecionar um pedido do meio da fila perderia o avanço automático pros pedidos seguintes —
  // esses continuam abrindo em nova aba.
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

  const progress = queue.length > 1 ? <MultiOrderProgress total={queue.length} current={index} /> : null;

  if (phase === "paid" && order) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {progress}
        <PartyPopper className="mx-auto mb-2 size-8 text-emerald-600 dark:text-emerald-400" />
        <p className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">Pagamento confirmado!</p>
        <div className="mx-auto mt-4 max-w-xs rounded-lg border bg-muted/30 p-4 text-left text-sm">
          <p className="font-medium">{order.eventName}</p>
          <p className="text-muted-foreground">
            {order.quantity}x {order.ticketTypeName}
            {order.batchName && ` · ${order.batchName}`}
          </p>
          <p className="mt-1 font-semibold">{formatCurrencyBRL(order.totalAmount)}</p>
        </div>
        <div className="mx-auto mt-4 max-w-xs text-left">
          <OrderTicketsList orderId={order.id} />
        </div>
        <Button asChild className="mt-6">
          <Link href="/pedidos">Ver meus pedidos</Link>
        </Button>
      </div>
    );
  }

  if (phase === "uncertain") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {progress}
        <Loader2 className="mx-auto mb-4 size-8 animate-spin text-primary" />
        <p className="font-medium">Confirmando o pagamento...</p>
        <p className="mt-2 text-sm text-muted-foreground">Isso pode levar mais alguns segundos.</p>
      </div>
    );
  }

  if (phase === "settled-unpaid") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {progress}
        <p className="text-lg font-semibold">Não conseguimos confirmar esse pagamento automaticamente.</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Confira em Meus pedidos daqui a alguns minutos — se ele foi concluído, o status muda pra
          &ldquo;Pago&rdquo; assim que recebermos a confirmação.
        </p>
        <Button asChild className="mt-4">
          <Link href="/pedidos">Ver meus pedidos</Link>
        </Button>
      </div>
    );
  }

  if (order?.status === "PENDING" && order.paymentUrl) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {progress}
        <Loader2 className="mx-auto mb-4 size-8 animate-spin text-primary" />
        <p className="font-medium">Pronto para pagamento</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {isLastInQueue
            ? "Redirecionando você para o pagamento..."
            : "Isso abre numa aba nova só pra pagar este pedido. Deixe esta aba aberta — ela avança sozinha assim que confirmarmos, ou volte aqui depois de pagar."}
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

  if (phase === "timed-out") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        {progress}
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
      {progress}
      <Loader2 className="mx-auto mb-4 size-8 animate-spin text-primary" />
      <p className="font-medium">Confirmando sua reserva...</p>
      <p className="mt-2 text-sm text-muted-foreground">Isso costuma ser rápido. Não feche esta página.</p>
    </div>
  );
}
