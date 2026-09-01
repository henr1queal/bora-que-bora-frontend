import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

/**
 * Mutações autenticadas agora saem direto do browser pro core-api (cookie HttpOnly) — não passam
 * mais por Server Action, então perderam o gancho natural pra invalidar cache do Next. Esse
 * endpoint same-origin é chamado pelo client logo depois de uma mutação bem-sucedida (publicar
 * evento, criar lote, etc.) só pra repassar o `revalidateTag`. Sem dado sensível, sem auth própria
 * — o pior caso de abuso é forçar um recompute de cache mais cedo, não um problema de segurança.
 */
export async function POST(request: Request) {
  const { tag } = (await request.json().catch(() => ({}))) as { tag?: string };
  if (!tag) {
    return NextResponse.json({ error: "Informe { tag }." }, { status: 400 });
  }
  revalidateTag(tag, "max");
  return NextResponse.json({ revalidated: true });
}
