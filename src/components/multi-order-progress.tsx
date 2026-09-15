import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Versão simples: só sabe se cada posição da fila já passou, é a atual, ou ainda não chegou —
 * não acompanha o status real dos itens futuros (isso exigiria pollar todos em paralelo, não só o
 * atual — fica pra uma versão maior depois, se fizer sentido).
 */
export function MultiOrderProgress({ total, current }: { total: number; current: number }) {
  return (
    <div className="mb-4 flex items-center justify-center gap-1.5">
      {Array.from({ length: total }, (_, i) => {
        const done = i < current;
        const isCurrent = i === current;
        return (
          <div
            key={i}
            className={cn(
              "flex size-6 items-center justify-center rounded-full border text-xs font-medium",
              done && "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
              isCurrent && "border-primary bg-primary/10 text-primary",
              !done && !isCurrent && "border-muted-foreground/30 text-muted-foreground"
            )}
            title={`Pedido ${i + 1} de ${total}`}
          >
            {done ? <Check className="size-3.5" /> : isCurrent ? <Loader2 className="size-3.5 animate-spin" /> : i + 1}
          </div>
        );
      })}
    </div>
  );
}
