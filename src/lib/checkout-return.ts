const STORAGE_KEY = "lastCheckoutOrderIds";
const TTL_MS = 60 * 60 * 1000;

interface StoredCheckoutOrders {
  orderIds: string[];
  expiresAt: number;
}

/**
 * A Asaas não aceita callback dinâmica por pedido (URL de retorno é fixa por ambiente) — não dá pra
 * saber "veio de qual pedido" pelo redirect. Guardamos localmente, no navegador de quem está
 * comprando, os pedidos desta sessão de checkout, pra "Meus pedidos" poder destacá-los ao voltar.
 */
export function rememberCheckoutOrders(orderIds: string[]) {
  if (typeof window === "undefined" || orderIds.length === 0) return;
  try {
    const stored: StoredCheckoutOrders = { orderIds, expiresAt: Date.now() + TTL_MS };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // localStorage pode não estar disponível (aba anônima, storage bloqueado) — é só uma conveniência visual
  }
}

/** Lê e imediatamente limpa — o destaque só deve aparecer uma vez, na primeira volta. */
export function consumeCheckoutOrders(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    window.localStorage.removeItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCheckoutOrders;
    if (!Array.isArray(parsed.orderIds) || Date.now() > parsed.expiresAt) return [];
    return parsed.orderIds;
  } catch {
    return [];
  }
}
