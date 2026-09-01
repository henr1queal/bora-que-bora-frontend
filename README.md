# bora-que-bora

Frontend (Next.js, App Router) do marketplace de ingressos. Consome o backend em `../worldcup-tickets` (três serviços Spring Boot + Postgres/Redis/Kafka via docker compose).

## Rodando localmente

1. Suba o backend primeiro — veja `../worldcup-tickets/README.md` (`docker compose up -d --build`). Isso já sobe com um usuário/evento de demonstração (`demo@boraquebora.dev` / `Demo1234!`).
2. Nesse projeto:

```bash
cp .env.example .env.local
npm install
npm run dev
```

Abra http://localhost:3000.

## Stack

Next 16 (App Router), Tailwind v4, shadcn/ui, react-hook-form + zod, Tiptap. Auth por cookie HttpOnly (sem token em localStorage) — ver `CLAUDE.md`/`AGENTS.md` pros detalhes de arquitetura e convenções.
