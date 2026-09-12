import "server-only";
import type { ApiResult } from "./result";

export type { ApiResult };

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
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
    // corpo não é JSON (ex.: 401/403 sem corpo, resposta padrão do Spring Security) — cai no fallback abaixo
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

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Repassado direto pro fetch do Next.js — { revalidate, tags }. Só faz sentido em GET. */
  next?: NextFetchRequestConfig;
  cache?: RequestCache;
  headers?: Record<string, string>;
}

export async function request<T>(
  baseUrl: string,
  path: string,
  opts: RequestOptions = {}
): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { ...opts.headers };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      cache: opts.cache,
      next: opts.next,
    });
  } catch {
    return {
      ok: false,
      status: 0,
      message: "Não foi possível conectar ao servidor. Tente novamente em instantes.",
    };
  }

  if (res.status === 204 || res.status === 202) {
    return { ok: true, data: undefined as T };
  }

  if (!res.ok) {
    return { ok: false, status: res.status, message: await parseErrorMessage(res) };
  }

  // Alguns 200 vêm com corpo vazio — res.json() quebra nesse caso.
  const text = await res.text();
  const data = (text ? JSON.parse(text) : undefined) as T;
  return { ok: true, data };
}

/** Para Server Components: falha vira exceção (ApiError), pra usar com notFound()/error.tsx. */
export async function requestOrThrow<T>(
  baseUrl: string,
  path: string,
  opts: RequestOptions = {}
): Promise<T> {
  const result = await request<T>(baseUrl, path, opts);
  if (!result.ok) throw new ApiError(result.status, result.message);
  return result.data;
}
