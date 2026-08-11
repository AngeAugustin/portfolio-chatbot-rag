# Déploiement Vercel — Phase 8

Guide pas à pas pour mettre le chatbot en production.

---

## Prérequis

Avant de déployer, vérifiez en local :

```bash
npm run build          # doit passer sans erreur
npm run lint
npm run test:supabase  # connexion Supabase + RPC match_documents
npm run eval:rag       # 16/16 tests retrieval + guardrails
```

Supabase doit déjà être configuré (`supabase/setup-complete.sql` exécuté) et indexé :

```bash
npm run ingest
```

---

## 1. Pousser le code sur GitHub

```bash
git add .
git commit -m "Prepare Vercel deployment"
git push origin main
```

> Ne jamais committer `.env.local` — il est ignoré par `.gitignore`.

---

## 2. Créer le projet Vercel

1. [vercel.com/new](https://vercel.com/new) → **Import Git Repository**
2. Sélectionner `portfolio-chatbot`
3. Framework : **Next.js** (détecté automatiquement)
4. Build Command : `npm run build` (défaut)
5. Output Directory : laisser vide (défaut Next.js)
6. Install Command : `npm install` (défaut)

Cliquer **Deploy** — le premier build échouera probablement sans les variables d'environnement ; c'est normal.

---

## 3. Variables d'environnement

Dans **Vercel → Project → Settings → Environment Variables**, ajouter :

| Variable | Environnements | Description |
|----------|----------------|-------------|
| `GEMINI_API_KEY` | Production, Preview, Development | Clé API Google Gemini |
| `SUPABASE_URL` | Production, Preview, Development | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview, Development | Clé **service_role** (secret, serveur uniquement) |

Optionnel :

| Variable | Défaut | Description |
|----------|--------|-------------|
| `GEMINI_CHAT_MODEL` | `gemini-2.5-flash` | Modèle de chat |

Copier les valeurs depuis votre `.env.local` local.

**Important :**

- Utiliser la clé **service_role**, pas la clé `anon` / publishable.
- Ne **jamais** préfixer `SUPABASE_SERVICE_ROLE_KEY` par `NEXT_PUBLIC_`.
- Référence : [docs/SUPABASE_SETUP.md](./SUPABASE_SETUP.md), [docs/GEMINI_SETUP.md](./GEMINI_SETUP.md).

Après ajout des variables → **Redeploy** (Deployments → … → Redeploy).

---

## 4. Indexer le contenu (ingestion)

L'ingestion **ne s'exécute pas** sur Vercel au build. Lancez-la **en local** en pointant vers le même Supabase que la prod :

```bash
# .env.local avec les mêmes SUPABASE_* que Vercel
npm run ingest
```

Vérification :

```bash
npm run test:supabase
# → document_chunks rows: 110 (ou > 0)
```

À refaire après chaque modification de `content/`.

Optionnel (perf) : exécuter `supabase/indexes-after-ingest.sql` dans le SQL Editor Supabase.

---

## 5. Vérifier la production

### Chat

1. Ouvrir l'URL Vercel (`*.vercel.app`)
2. Ouvrir le widget → poser une question (ex. « Quels projets React ? »)
3. DevTools → Network → `POST /api/chat` :
   - **Status** : 200
   - **Response Headers** : `X-Chat-Mode: rag` (si Supabase configuré)

### Garde-fous

- Question salaire → refus immédiat, pas d'appel LLM
- Question hors scope → orientation contact

### Pages

- `/` — hero + widget
- `/how-it-works` — pipeline RAG

---

## 6. Domaine personnalisé (optionnel)

Vercel → **Settings → Domains** → ajouter `chat.augustinfachehoun.dev` (ou sous-domaine de votre choix).

Pour intégrer le widget sur le portfolio principal (`augustinfachehoun.dev`) si repo séparé :

- **Option A** — iframe vers l'URL du chatbot
- **Option B** — monorepo / package partagé
- **Option C** — lien « Discuter avec l'assistant » ouvrant le chatbot en nouvel onglet

---

## Checklist finale

- [ ] `.env.local` absent du dépôt Git
- [ ] Variables Vercel configurées (3 obligatoires)
- [ ] `npm run ingest` exécuté (chunks en base)
- [ ] `X-Chat-Mode: rag` en production
- [ ] Rate limiting actif (20 req / 15 min / IP)
- [ ] Disclaimer visible dans le chat (Gemini / RAG)

---

## Limitations connues (Vercel Hobby)

| Sujet | Détail |
|-------|--------|
| **Timeout** | Hobby : max **10 s** par fonction serverless. Les réponses longues peuvent être tronquées. Plan Pro : jusqu'à 60 s (`maxDuration` déjà configuré dans la route). |
| **Rate limit** | Stockage **en mémoire** (`lib/rateLimit.ts`) — efficace par instance, pas global sur tout le edge. Suffisant pour un portfolio ; pour un trafic élevé, migrer vers Vercel KV ou Upstash Redis. |
| **Ingestion** | Toujours **locale** ou CI one-shot — pas au runtime Vercel. |

---

## Dépannage

| Symptôme | Cause probable | Action |
|----------|----------------|--------|
| 503 « AI service not configured » | `GEMINI_API_KEY` manquante | Ajouter la variable + redeploy |
| `X-Chat-Mode: baseline` | Supabase absent sur Vercel | Ajouter `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` |
| Réponses vagues / « je ne sais pas » | Chunks non indexés | `npm run ingest` |
| 429 Gemini | Quota API | Attendre ou upgrader le plan Gemini |
| 429 chat | Rate limit IP | Attendre 15 min ou ajuster `lib/rateLimit.ts` |
| Build OK mais chat 500 | Clé Supabase incorrecte | Vérifier service_role, pas anon |

---

## Commandes utiles

```bash
# CLI Vercel (optionnel)
npx vercel login
npx vercel link
npx vercel env pull .env.vercel.local   # pull env depuis Vercel
npx vercel --prod                        # deploy production
```

---

## Références

- [ROADMAP.md](./ROADMAP.md) — Phase 8
- [RAG_MODES.md](./RAG_MODES.md) — vérifier le mode actif
- [TESTING.md](./TESTING.md) — tests manuels et `eval:rag`
