function formatHoursAsDuration(hours: number): string {
  if (hours > 0 && hours % 24 === 0) {
    const days = hours / 24;
    return `${days} dia${days > 1 ? "s" : ""}`;
  }
  return `${hours}h`;
}

/** Explícito pro comprador (na página do evento e no pedido de estorno) — evita contato manual com o suporte pra saber o prazo. */
export function formatRefundPolicy(refundCutoffHours: number): string {
  return `Estornos aceitos até ${formatHoursAsDuration(refundCutoffHours)} antes do evento, ou 7 dias `
    + "da compra — o que vier primeiro. Ingresso já validado na portaria nunca pode ser estornado.";
}

export function formatHolderNameChangePolicy(enabled: boolean, cutoffHours: number | null): string {
  if (!enabled) {
    return "Troca de titular do ingresso não é permitida para este evento.";
  }
  if (cutoffHours != null) {
    return `Troca de titular permitida até ${formatHoursAsDuration(cutoffHours)} antes do evento (ou `
      + "até o check-in, o que vier primeiro).";
  }
  return "Troca de titular do ingresso permitida até o check-in.";
}

export function formatCurrencyBRL(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatDateLong(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Aguardando pagamento",
  PAID: "Pago",
  FAILED: "Falhou",
  REFUNDED: "Estornado",
  CANCELLED: "Cancelado",
  REFUND_FAILED: "Falha no estorno",
};

export function formatOrderStatus(status: string): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}

const BATCH_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Programado",
  ACTIVE: "Disponível",
  SOLD_OUT: "Esgotado",
  CLOSED: "Encerrado",
};

export function formatBatchStatus(status: string): string {
  return BATCH_STATUS_LABELS[status] ?? status;
}

/**
 * Máscara progressiva enquanto o usuário digita — CPF (11 dígitos, só numérico) ou CNPJ (14
 * posições). Uma letra em qualquer posição já indica o novo CNPJ alfanumérico da Receita (12
 * alfanuméricos + 2 dígitos verificadores) — nesse caso sempre usa o agrupamento de CNPJ, mesmo
 * com menos de 14 caracteres digitados ainda. Sem letra, comportamento idêntico a antes.
 */
export function maskCpfCnpj(value: string): string {
  const raw = value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 14);
  const hasLetter = /[A-Z]/.test(raw);

  if (!hasLetter && raw.length <= 11) {
    return raw
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return raw
    .replace(/([0-9A-Z]{2})([0-9A-Z])/, "$1.$2")
    .replace(/([0-9A-Z]{3})([0-9A-Z])/, "$1.$2")
    .replace(/([0-9A-Z]{3})([0-9A-Z])/, "$1/$2")
    .replace(/([0-9A-Z]{4})([0-9A-Z]{1,2})$/, "$1-$2");
}

/** Máscara progressiva enquanto o usuário digita — celular (11 dígitos) ou fixo (10 dígitos). */
export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length > 10) {
    return digits.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
  }
  return digits.replace(/(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
}
