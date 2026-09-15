"use client";

import type { ApiResult } from "./result";

const CORE_API_URL = process.env.NEXT_PUBLIC_CORE_API_URL;
if (!CORE_API_URL) {
  throw new Error("Variável de ambiente NEXT_PUBLIC_CORE_API_URL não configurada (.env.local).");
}

interface ErrorBody {
  error?: unknown;
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ErrorBody;
    if (typeof body.error === "string" && body.error.length > 0) {
      return body.error;
    }
  } catch {
    // corpo não é JSON — cai no fallback abaixo
  }
  switch (res.status) {
    case 401:
      return "Sessão expirada. Faça login novamente.";
    case 403:
      return "Você não tem permissão para fazer isso.";
    case 404:
      return "Não encontrado.";
    default:
      return `Erro inesperado (HTTP ${res.status}).`;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /**
   * Aborta a chamada depois de N ms — sem isso, uma conexão pendurada (nem erro nem resposta) faz
   * o await nunca resolver. A maioria das telas pode esperar; a portaria não pode (ver
   * painel/portaria/[eventId]/page.tsx) — travar ali significa ninguém mais entra no evento.
   */
  timeoutMs?: number;
}

async function rawRequest(path: string, opts: RequestOptions): Promise<Response> {
  const isFormData = opts.body instanceof FormData;
  const headers: Record<string, string> = {};
  // Content-Type do multipart (com boundary) é definido pelo próprio browser — não pode ser setado à mão.
  if (opts.body !== undefined && !isFormData) headers["Content-Type"] = "application/json";

  const controller = opts.timeoutMs ? new AbortController() : undefined;
  const timeoutId = controller ? setTimeout(() => controller.abort(), opts.timeoutMs) : undefined;

  try {
    return await fetch(`${CORE_API_URL}${path}`, {
      method: opts.method ?? "GET",
      headers,
      credentials: "include", // manda/recebe os cookies HttpOnly accessToken/refreshToken
      body: isFormData ? (opts.body as FormData) : opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller?.signal,
    });
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}

async function toApiResult<T>(res: Response): Promise<ApiResult<T>> {
  if (res.status === 204 || res.status === 202) {
    return { ok: true, data: undefined as T };
  }
  if (!res.ok) {
    return { ok: false, status: res.status, message: await parseErrorMessage(res) };
  }
  // Alguns 200 vêm com corpo vazio (ex: POST /tickets/checkin) — res.json() quebra nesse caso.
  const text = await res.text();
  const data = (text ? JSON.parse(text) : undefined) as T;
  return { ok: true, data };
}

// O refresh token é de uso único (rotaciona a cada chamada no backend). Se duas chamadas
// dispararem uma renovação ao mesmo tempo — dois 401 simultâneos, ou o próprio efeito de
// hidratação do AuthProvider rodando duas vezes por causa do React StrictMode em dev —, a segunda
// mandaria um refresh token já invalidado pela primeira e falharia, derrubando a sessão à toa.
// Esse único ponto (compartilhado pela hidratação inicial E pelo retry automático de 401 logo
// abaixo) garante que só exista uma renovação em voo por vez; quem chegar depois só espera ela.
let refreshInFlight: Promise<ApiResult<unknown>> | null = null;

export function refreshAuth<T>(): Promise<ApiResult<T>> {
  if (!refreshInFlight) {
    refreshInFlight = rawRequest("/auth/refresh", { method: "POST" })
      .then((res) => toApiResult(res))
      .catch(() => ({
        ok: false as const,
        status: 0,
        message: "Não foi possível conectar ao servidor. Tente novamente em instantes.",
      }))
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight as Promise<ApiResult<T>>;
}

/** true faz um retry automático via /auth/refresh quando a primeira tentativa vier 401. */
export async function request<T>(
  path: string,
  opts: RequestOptions & { retryOn401?: boolean } = {}
): Promise<ApiResult<T>> {
  const { retryOn401 = true, ...requestOpts } = opts;

  let res: Response;
  try {
    res = await rawRequest(path, requestOpts);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { ok: false, status: 0, message: "Tempo esgotado — tente de novo." };
    }
    return {
      ok: false,
      status: 0,
      message: "Não foi possível conectar ao servidor. Tente novamente em instantes.",
    };
  }

  if (res.status === 401 && retryOn401) {
    const refreshed = await refreshAuth<unknown>();
    if (refreshed.ok) {
      return request<T>(path, { ...opts, retryOn401: false });
    }
  }

  return toApiResult<T>(res);
}
