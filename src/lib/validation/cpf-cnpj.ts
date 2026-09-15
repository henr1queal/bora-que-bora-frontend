/**
 * Só formato/tamanho — sem checksum (o dígito verificador de verdade fica só no backend, pra não
 * duplicar o algoritmo em dois lugares e correr risco de divergir). CPF continua só numérico (11
 * dígitos); CNPJ aceita o novo formato alfanumérico da Receita (12 alfanuméricos + 2 dígitos
 * verificadores, sempre numéricos).
 */
export function isValidCpfCnpjShape(value: string): boolean {
  const raw = normalizeCpfCnpj(value);
  if (raw.length === 11) return /^\d{11}$/.test(raw);
  if (raw.length === 14) return /^[0-9A-Z]{12}\d{2}$/.test(raw);
  return false;
}

/** Só CNPJ (14 posições) — produtora agora exige CNPJ, não aceita mais CPF (ver core-api). */
export function isValidCnpjShape(value: string): boolean {
  const raw = normalizeCpfCnpj(value);
  return raw.length === 14 && /^[0-9A-Z]{12}\d{2}$/.test(raw);
}

/** Remove só pontuação/espaço e uppercasa — preserva letras (essencial pro CNPJ alfanumérico). */
export function normalizeCpfCnpj(value: string): string {
  return value.toUpperCase().replace(/[^0-9A-Z]/g, "");
}
