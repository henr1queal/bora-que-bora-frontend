import { CatalogBrowser } from "@/components/catalog-browser";
import { listPublicEvents } from "@/lib/api/core";
import { BRAZILIAN_STATES, type BrazilianState } from "@/lib/types";

function parseState(value?: string): BrazilianState | undefined {
  return value && (BRAZILIAN_STATES as readonly string[]).includes(value)
    ? (value as BrazilianState)
    : undefined;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; state?: string; q?: string }>;
}) {
  const { page: pageParam, state, q } = await searchParams;
  const page = Math.max(0, Number(pageParam ?? 0) || 0);

  const result = await listPublicEvents(page, 20, { state: parseState(state), q });

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-violet-700 via-purple-700 to-fuchsia-600 text-white">
        <div
          className="absolute inset-0 opacity-40 mix-blend-soft-light"
          style={{
            backgroundImage:
              "radial-gradient(circle at 15% 20%, white 0, transparent 35%), radial-gradient(circle at 85% 75%, white 0, transparent 40%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Bora que bora</h1>
          <p className="mt-3 max-w-xl text-lg text-white/90">
            Shows, festas e experiências de produtoras de todo o Brasil. Encontre o próximo evento e
            garanta seu ingresso.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <CatalogBrowser
          initialResult={result}
          initialState={parseState(state) ?? ""}
          initialQuery={q ?? ""}
          initialPage={page}
        />
      </div>
    </div>
  );
}
