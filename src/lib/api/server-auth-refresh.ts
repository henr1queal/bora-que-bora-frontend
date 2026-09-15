import "server-only";
import { cookies } from "next/headers";
import { requireEnv } from "../env";

const CORE_API_URL = requireEnv("CORE_API_URL");

interface ParsedCookie {
  name: string;
  value: string;
  options: {
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "lax" | "strict" | "none";
    path?: string;
    domain?: string;
    maxAge?: number;
  };
}

/**
 * Parser mínimo de "Set-Cookie" cru — só precisa entender exatamente o formato que
 * AuthController.addCookie (core-api) produz, não o formato genérico de qualquer servidor.
 */
function parseSetCookieHeader(raw: string): ParsedCookie {
  const parts = raw.split(";").map((p) => p.trim());
  const [nameValue, ...attrs] = parts;
  const eqIndex = nameValue.indexOf("=");
  const name = nameValue.slice(0, eqIndex);
  const value = nameValue.slice(eqIndex + 1);

  const options: ParsedCookie["options"] = {};
  for (const attr of attrs) {
    const [rawKey, rawVal] = attr.split("=");
    const key = rawKey.toLowerCase();
    if (key === "httponly") options.httpOnly = true;
    else if (key === "secure") options.secure = true;
    else if (key === "path") options.path = rawVal;
    else if (key === "domain") options.domain = rawVal;
    else if (key === "max-age") options.maxAge = Number(rawVal);
    else if (key === "samesite") options.sameSite = rawVal.toLowerCase() as "lax" | "strict" | "none";
  }
  return { name, value, options };
}

// Dedupe por valor do refresh token (não um singleton único — este processo atende requisições
// concorrentes de vários usuários ao mesmo tempo; travar por um lock global bloquearia usuário A
// esperando o refresh de usuário B). RefreshTokenService (core-api) é de uso único — duas chamadas
// reais com o MESMO refresh token de verdade invalidariam uma a outra, daí o dedupe.
const refreshInFlight = new Map<string, Promise<boolean>>();

/** Renova accessToken/refreshToken do lado do servidor, escrevendo os cookies novos na resposta atual. */
export async function refreshAccessTokenServerSide(): Promise<boolean> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refreshToken")?.value;
  if (!refreshToken) return false;

  const existing = refreshInFlight.get(refreshToken);
  if (existing) return existing;

  const promise = doRefresh(refreshToken, cookieStore).finally(() => {
    refreshInFlight.delete(refreshToken);
  });
  refreshInFlight.set(refreshToken, promise);
  return promise;
}

async function doRefresh(
  refreshToken: string,
  cookieStore: Awaited<ReturnType<typeof cookies>>
): Promise<boolean> {
  let res: Response;
  try {
    res = await fetch(`${CORE_API_URL}/auth/refresh`, {
      method: "POST",
      headers: { Cookie: `refreshToken=${refreshToken}` },
    });
  } catch {
    return false;
  }
  if (!res.ok) return false;

  const setCookies = res.headers.getSetCookie();
  if (setCookies.length === 0) return false;

  for (const raw of setCookies) {
    const { name, value, options } = parseSetCookieHeader(raw);
    cookieStore.set(name, value, options);
  }
  return true;
}
