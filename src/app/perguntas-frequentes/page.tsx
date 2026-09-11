import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Perguntas frequentes",
  description: `Dúvidas comuns sobre compra de ingressos, pagamento e reembolso na ${SITE_NAME}.`,
};

const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: "Como funciona a compra de ingressos?",
    answer:
      "Escolha o evento, selecione o tipo e a quantidade de ingressos, e finalize o pagamento. Depois de confirmado, os ingressos ficam disponíveis na sua conta em \"Meus pedidos\", com QR code individual pra cada um.",
  },
  {
    question: "Onde encontro meu ingresso depois da compra?",
    answer:
      "Na sua conta, em \"Meus pedidos\". Cada ingresso pode ser baixado em PDF com o QR code de entrada — não precisa imprimir, o celular já basta.",
  },
  {
    question: "Posso pedir reembolso?",
    answer:
      "Sim, em \"Meus pedidos\" há uma opção de solicitar reembolso. O prazo e as condições seguem a política de cada evento e a produtora responsável.",
  },
  {
    question: "O que acontece se o evento for cancelado?",
    answer:
      "Se a produtora cancelar o evento, o reembolso dos pedidos pagos é processado automaticamente — você não precisa solicitar nada.",
  },
  {
    question: "Quais formas de pagamento são aceitas?",
    answer:
      "O pagamento é processado por um parceiro especializado (Asaas). As formas disponíveis variam por evento, mas geralmente incluem cartão de crédito e Pix.",
  },
  {
    question: "Como faço pra vender ingressos na plataforma?",
    answer:
      "Crie uma conta, cadastre sua produtora na \"Área da produtora\" e publique seu evento. Cada usuário pode ter uma produtora, com controle total sobre eventos, ingressos e equipe de portaria.",
  },
  {
    question: "Meu ingresso é intransferível?",
    answer:
      "O ingresso é vinculado à sua conta, mas o QR code é o que é validado na entrada — se você repassá-lo a alguém, essa pessoa consegue entrar normalmente.",
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="mb-2 text-3xl font-bold tracking-tight">Perguntas frequentes</h1>
      <p className="mb-10 text-muted-foreground">
        Não achou o que procurava? Fale com a gente pelo rodapé desta página.
      </p>

      <div className="space-y-8">
        {FAQ_ITEMS.map((item) => (
          <div key={item.question}>
            <h2 className="mb-1.5 font-semibold">{item.question}</h2>
            <p className="text-sm text-muted-foreground">{item.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
