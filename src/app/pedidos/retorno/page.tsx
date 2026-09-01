import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Pagamento em confirmação" };

/**
 * Destino pós-pagamento na Asaas. Hoje as callback URLs (`asaas.checkout.*-url`) são fixas no
 * worker-bookings — não carregam reservationId/orderId — então esta página não tenta correlacionar
 * o retorno a um pedido específico; só orienta o comprador a conferir "Meus pedidos".
 */
export default function ReturnPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <CheckCircle2 className="mx-auto mb-4 size-10 text-primary" />
      <h1 className="text-xl font-semibold">Pagamento em confirmação</h1>
      <p className="mt-2 text-muted-foreground">
        Recebemos o retorno do pagamento. A confirmação pode levar alguns instantes — acompanhe o status
        do seu pedido em Meus pedidos.
      </p>
      <Button asChild className="mt-6">
        <Link href="/pedidos">Ver meus pedidos</Link>
      </Button>
    </div>
  );
}
