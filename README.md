# Portfolio Chatbot RAG

Chatbot bilingue (FR/EN) intégré au portfolio d'Augustin FACHEHOUN — assistant IA alimenté par **RAG** (Gemini + Supabase pgvector).

## Fonctionnalités

- Widget chat flottant avec streaming
- RAG : recherche vectorielle sur `content/` (about, skills, projets)
- Fallback baseline si Supabase absent
- Garde-fous (salaire, hors scope)
- Page `/how-it-works` — explication du pipeline

## Démarrage local

```bash
npm install
cp .env.example .env.local   # puis remplir les clés
npm run dev
```

Variables requises — voir [`.env.example`](./.env.example).

```bash
npm run test:supabase   # vérifie Supabase
npm run ingest          # indexe content/ → Supabase
npm run eval:rag        # 16 tests retrieval + guardrails
```

## Scripts

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build production |
| `npm run lint` | ESLint |
| `npm run ingest` | Indexation RAG (local → Supabase) |
| `npm run eval:rag` | Évaluation retrieval |
| `npm run test:supabase` | Test connexion + RPC |

## Documentation

| Fichier | Sujet |
|---------|-------|
| [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) | **Déploiement Vercel (Phase 8)** |
| [docs/ROADMAP.md](./docs/ROADMAP.md) | Phases du projet |
| [docs/RAG_MODES.md](./docs/RAG_MODES.md) | Mode RAG vs baseline |
| [docs/SUPABASE_SETUP.md](./docs/SUPABASE_SETUP.md) | Configuration Supabase |
| [docs/GEMINI_SETUP.md](./docs/GEMINI_SETUP.md) | Configuration Gemini |
| [docs/TESTING.md](./docs/TESTING.md) | Tests et tuning |

## Déploiement Vercel

Voir **[docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)** pour le guide complet.

Résumé :

1. Importer le repo sur [vercel.com/new](https://vercel.com/new)
2. Configurer `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
3. Redéployer
4. Lancer `npm run ingest` en local (même Supabase que la prod)

## Stack

Next.js 16 · TypeScript · Tailwind v4 · Google Gemini · Supabase pgvector · Vercel
