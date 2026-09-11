import Link from "next/link";
import { Button } from "@/components/ui/button";

export function NotFoundState({ backHref = "/", backLabel = "Voltar" }: { backHref?: string; backLabel?: string }) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="mb-2 text-2xl font-bold tracking-tight">Página não encontrada</h1>
      <p className="mb-6 text-muted-foreground">O que você procura não existe ou não está disponível.</p>
      <Button asChild>
        <Link href={backHref}>{backLabel}</Link>
      </Button>
    </div>
  );
}
