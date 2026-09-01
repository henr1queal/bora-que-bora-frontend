/** Converte um instant ISO (UTC) pro formato local que <input type="datetime-local"> espera. */
export function isoToLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Converte o valor de <input type="datetime-local"> (hora local do navegador) pra instant ISO/UTC. */
export function localInputValueToIso(value: string): string {
  return new Date(value).toISOString();
}
