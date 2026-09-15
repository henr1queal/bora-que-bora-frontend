/**
 * Aplica máscara de CPF (11 dígitos, só numérico) ou CNPJ (14 posições) conforme a quantidade
 * digitada. Uma letra em qualquer posição indica o novo CNPJ alfanumérico da Receita — nesse caso
 * sempre usa o agrupamento de CNPJ, mesmo com menos de 14 caracteres ainda.
 */
export function formatCpfCnpj(value: string): string {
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

/** Aplica máscara de telefone: (00) 0000-0000 pra fixo, (00) 00000-0000 pra celular. */
export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (digits.length <= 10) {
    return digits
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d{1,4})$/, "$1-$2");
  }

  return digits
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d{1,4})$/, "$1-$2");
}
