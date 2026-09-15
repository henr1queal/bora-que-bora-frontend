/**
 * Nome do titular do ingresso precisa ter nome e sobrenome (mínimo 2 palavras) — um nome único não
 * dá pra conferir na portaria (quem está lá não sabe se é realmente da pessoa que aparece no documento).
 */
export function isValidFullName(value: string): boolean {
  return value.trim().split(/\s+/).filter(Boolean).length >= 2;
}
