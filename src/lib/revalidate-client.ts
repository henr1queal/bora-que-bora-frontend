"use client";

/** Chama nosso próprio Route Handler (same-origin) pra invalidar cache do Next após uma mutação. */
export function revalidateTagClient(tag: string) {
  fetch("/api/revalidate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tag }),
  }).catch(() => {
    // best-effort — se falhar, o conteúdo público só demora até o revalidate por tempo de qualquer forma
  });
}
