import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          © {new Date().getFullYear()} {SITE_NAME}. Todos os direitos reservados.
        </p>
        <nav className="flex gap-4">
          <Link href="/" className="hover:text-foreground">
            Eventos
          </Link>
          <Link href="/painel" className="hover:text-foreground">
            Área da produtora
          </Link>
        </nav>
      </div>
    </footer>
  );
}
