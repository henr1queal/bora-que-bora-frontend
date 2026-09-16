const STORAGE_KEY_PREFIX = "referral:";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredReferral {
  code: string;
  expiresAt: number;
}

/** Atribuição "last touch" — um novo ?ref= na URL sempre substitui o anterior pro mesmo evento. */
export function rememberReferralCode(eventId: string, code: string) {
  if (typeof window === "undefined") return;
  try {
    const stored: StoredReferral = { code, expiresAt: Date.now() + TTL_MS };
    window.localStorage.setItem(STORAGE_KEY_PREFIX + eventId, JSON.stringify(stored));
  } catch {
    // localStorage pode não estar disponível — é só atribuição de comissão, não impede a compra
  }
}

export function readReferralCode(eventId: string): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PREFIX + eventId);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as StoredReferral;
    if (Date.now() > parsed.expiresAt) return undefined;
    return parsed.code;
  } catch {
    return undefined;
  }
}
