"use client";

// Handoff client-only entre a página do evento, o checkout e a fila de pagamento.
// Não é persistência de longo prazo — só sobrevive à navegação dentro da mesma aba/compra.

export interface CartLineItem {
  eventId: string;
  ticketTypeId: string;
  batchId: string;
  quantity: number;
}

export interface ReservedLineItem extends CartLineItem {
  reservationId: string;
  expiresAt: string;
}

const CHECKOUT_CART_KEY = "bora-que-bora:checkout-cart";
const PAYMENT_QUEUE_KEY = "bora-que-bora:payment-queue";

function readJson<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    if (value === null) {
      sessionStorage.removeItem(key);
    } else {
      sessionStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // sessionStorage indisponível — nesse caso o checkout simplesmente não encontra os itens.
  }
}

/** Itens reservados (já com reservationId), aguardando o comprador preencher os dados em /checkout. */
export const checkoutCart = {
  read: () => readJson<ReservedLineItem[]>(CHECKOUT_CART_KEY),
  write: (items: ReservedLineItem[]) => writeJson(CHECKOUT_CART_KEY, items),
  clear: () => writeJson(CHECKOUT_CART_KEY, null),
};

/** Fila de reservationIds já com checkout enviado, aguardando pagamento um de cada vez. */
export const paymentQueue = {
  read: () => readJson<string[]>(PAYMENT_QUEUE_KEY),
  write: (reservationIds: string[]) => writeJson(PAYMENT_QUEUE_KEY, reservationIds),
  clear: () => writeJson(PAYMENT_QUEUE_KEY, null),
};
