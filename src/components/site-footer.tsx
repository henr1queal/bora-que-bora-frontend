import Link from "next/link";
import { CONTACT_EMAIL, SITE_NAME, SOCIAL_INSTAGRAM_URL, SOCIAL_WHATSAPP_URL } from "@/lib/constants";

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden>
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.77.46 3.45 1.27 4.9L2 22l5.25-1.38a9.94 9.94 0 0 0 4.79 1.22h.01c5.52 0 10-4.48 10-10s-4.48-9.84-10.01-9.84Zm5.86 14.24c-.25.7-1.45 1.34-2 1.43-.55.09-1.15.13-3.03-.63-2.54-1.03-4.18-3.63-4.31-3.8-.13-.17-1.03-1.37-1.03-2.61 0-1.24.65-1.85.88-2.1.23-.25.5-.31.67-.31.17 0 .33 0 .48.01.15.01.36-.06.56.43.21.5.71 1.73.77 1.85.06.13.1.28.02.45-.08.17-.13.28-.25.43-.13.15-.27.34-.38.46-.13.13-.26.27-.11.53.15.26.67 1.1 1.44 1.79 1 .88 1.83 1.16 2.09 1.29.26.13.42.11.57-.07.15-.17.65-.76.83-1.02.17-.26.34-.21.57-.13.23.09 1.47.69 1.72.82.25.13.42.19.48.3.06.11.06.63-.19 1.33Z" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/40 shadow-[inset_0_1px_0_0_rgba(0,0,0,0.03)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="font-semibold text-foreground">{SITE_NAME}</p>
            <p className="text-sm text-muted-foreground">
              Ingressos pra shows, festas e eventos em todo o Brasil.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-block text-sm text-muted-foreground hover:text-foreground"
            >
              {CONTACT_EMAIL}
            </a>
          </div>

          <nav className="flex flex-col gap-2 text-sm text-muted-foreground sm:items-end">
            <p className="text-xs font-semibold uppercase tracking-wide text-foreground/70">Navegação</p>
            <Link href="/" className="hover:text-foreground hover:underline">
              Eventos
            </Link>
            <Link href="/painel" className="hover:text-foreground hover:underline">
              Área da produtora
            </Link>
            <Link href="/perguntas-frequentes" className="hover:text-foreground hover:underline">
              Perguntas frequentes
            </Link>
            <Link href="/politica-de-privacidade" className="hover:text-foreground hover:underline">
              Privacidade e termos de uso
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col-reverse items-center gap-4 border-t pt-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. Todos os direitos reservados.
          </p>
          <div className="flex gap-3">
            <a
              href={SOCIAL_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-600 via-purple-600 to-orange-500 text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
            >
              <InstagramIcon />
            </a>
            <a
              href={SOCIAL_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="flex size-9 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:shadow-md"
            >
              <WhatsAppIcon />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
