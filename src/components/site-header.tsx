"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Ticket, LogOut, User, Package, Building2, Menu, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { logout } from "@/lib/api/core-client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SITE_NAME } from "@/lib/constants";

export function SiteHeader() {
  const { session, clearSession } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  async function handleLogout() {
    await logout().catch(() => {
      // se a chamada falhar, ainda limpamos a sessão local — não vale travar o usuário por isso
    });
    clearSession();
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
          <Ticket className="size-6 text-primary" strokeWidth={2.5} />
          {SITE_NAME}
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          <Button variant={pathname === "/" ? "secondary" : "ghost"} asChild className="font-medium">
            <Link href="/">Eventos</Link>
          </Button>
          <Button
            variant={pathname.startsWith("/painel") ? "secondary" : "ghost"}
            asChild
            className="font-medium"
          >
            <Link href="/painel">Área da produtora</Link>
          </Button>
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <User className="size-4" />
                  <span className="hidden sm:inline">{session.name.split(" ")[0]}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate">{session.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/pedidos">
                    <Package className="size-4" />
                    Meus pedidos
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/painel">
                    <Building2 className="size-4" />
                    Área da produtora
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/conta">
                    <User className="size-4" />
                    Minha conta
                  </Link>
                </DropdownMenuItem>
                {session.role === "ROOT" && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin">
                      <ShieldCheck className="size-4" />
                      Admin
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
                  <LogOut className="size-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden sm:inline-flex">
                <Link href="/entrar">Entrar</Link>
              </Button>
              <Button asChild>
                <Link href="/cadastro">Criar conta</Link>
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="sm:hidden" asChild>
            <Link href="/painel" aria-label="Área da produtora">
              <Menu className="size-5" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
