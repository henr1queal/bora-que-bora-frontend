"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

/**
 * Rede de segurança: o retorno do checkout da Asaas deveria bater no worker-bookings
 * (CheckoutReturnController), que já redireciona 302 pra /pedidos. Se algum dia a config de
 * ASAAS_PUBLIC_URL apontar errado (pro domínio do frontend em vez do backend), o navegador cai
 * aqui em vez de num 404 puro do Next — e a gente ainda manda o comprador pra onde ele precisa ir.
 */
export default function CheckoutReturnPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/pedidos");
  }, [router]);

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}
