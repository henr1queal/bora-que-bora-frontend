import type { Metadata } from "next";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Política de privacidade e termos de uso",
  description: `Como a ${SITE_NAME} trata seus dados, e as regras de uso da plataforma.`,
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="mb-2 text-3xl font-bold tracking-tight">Política de privacidade e termos de uso</h1>
      <p className="mb-10 text-sm text-muted-foreground">Última atualização: {new Date().getFullYear()}</p>

      <div className="space-y-8 text-sm text-muted-foreground [&_h2]:mb-2 [&_h2]:font-semibold [&_h2]:text-foreground [&_p+p]:mt-3">
        <section>
          <h2>1. Quem somos</h2>
          <p>
            A {SITE_NAME} é um marketplace de ingressos que conecta produtoras de eventos ao público
            comprador. Esta página explica quais dados coletamos, como usamos, e as regras gerais de uso
            da plataforma — tanto pra quem compra ingresso quanto pra quem vende.
          </p>
        </section>

        <section>
          <h2>2. Dados que coletamos</h2>
          <p>
            Nome, e-mail, telefone e CPF/CNPJ (obrigatório pra emissão de ingresso e processamento de
            pagamento), além de dados de navegação básicos (como cookies de sessão, necessários pro
            login funcionar). Produtoras também informam dados da empresa (CNPJ/CPF, telefone,
            e-mail de contato) pra cadastro na plataforma.
          </p>
        </section>

        <section>
          <h2>3. Como usamos seus dados</h2>
          <p>
            Usamos os dados só pro necessário: identificar você na compra, gerar e validar o ingresso
            (incluindo o QR code de entrada), processar pagamento e reembolso, e comunicar informações
            importantes sobre o evento (por e-mail).
          </p>
        </section>

        <section>
          <h2>4. Pagamento</h2>
          <p>
            O processamento de pagamento é feito por um parceiro especializado (Asaas). Não armazenamos
            dados de cartão de crédito — isso é feito diretamente pelo processador de pagamento, seguindo
            os padrões de segurança do setor.
          </p>
        </section>

        <section>
          <h2>5. Compartilhamento de dados</h2>
          <p>
            Compartilhamos com a produtora do evento os dados necessários pra ela organizar a portaria e
            atender obrigações legais (nome e CPF de quem compra ingresso pro evento dela). Não vendemos
            dados a terceiros.
          </p>
        </section>

        <section>
          <h2>6. Seus direitos (LGPD)</h2>
          <p>
            Você pode solicitar acesso, correção ou exclusão dos seus dados a qualquer momento, entrando
            em contato pelo e-mail abaixo, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).
          </p>
        </section>

        <section>
          <h2>7. Regras de uso</h2>
          <p>
            Ingressos são pessoais e intransferíveis quanto à responsabilidade da compra, mas o QR code é
            o que é validado na entrada. É proibido revender ingresso por valor superior ao de compra
            fora dos canais oficiais da plataforma. Produtoras são responsáveis pelas informações e
            realização dos eventos que publicam.
          </p>
        </section>

        <section>
          <h2>8. Contato</h2>
          <p>
            Dúvidas sobre privacidade ou estes termos: <a className="underline hover:text-foreground" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </section>

        <p className="border-t pt-6 text-xs italic">
          Este texto é um ponto de partida, escrito de boa fé — ainda não passou por revisão jurídica.
          Recomendamos validação com um advogado antes de tratar como documento legal definitivo.
        </p>
      </div>
    </div>
  );
}
