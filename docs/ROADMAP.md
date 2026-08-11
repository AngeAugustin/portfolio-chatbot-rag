# Roadmap — Portfolio Chatbot RAG

Documentation de référence pour le développement du chatbot intelligent du portfolio.
Ce document décrit l'architecture, les phases d'implémentation et l'ordre de travail.

---

## Objectif du projet

Construire un **chatbot intelligent** intégré au portfolio, capable de répondre aux questions des visiteurs (recruteurs, clients, curieux) sur le parcours, les projets et les compétences d'Augustin FACHEHOUN.

**Approche retenue :** Option 2 — API LLM + frontend custom + **RAG** (Retrieval-Augmented Generation).

---

## Décisions produit

| Décision | Choix |
|----------|-------|
| Langues | **Bilingue FR / EN** |
| Ton | Professionnel mais accessible |
| Garde-fous | Pas de salaire, pas d'infos personnelles sensibles |
| Contenu source | Dossier `content/` organisé par locale |
| LLM | API cloud (Google Gemini) |
| Vector store | Supabase pgvector |

---

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styles | Tailwind CSS v4 |
| LLM + embeddings | Google Gemini (`gemini-2.0-flash` + `gemini-embedding-001`) |
| Vector store | Supabase pgvector |
| Orchestration (optionnel) | Vercel AI SDK |
| Déploiement | Vercel |

> Google Gemini remplace OpenAI — voir `docs/GEMINI_SETUP.md`.
> Modes RAG vs baseline — voir `docs/RAG_MODES.md`.

---

## Structure du contenu (base de connaissances)

```
content/
├── fr/
│   ├── about.md
│   ├── skills.md
│   └── projects/
│       └── *.md          # un fichier par projet
└── en/
    ├── about.md
    ├── skills.md
    └── projects/
        └── *.md
```

Chaque fichier markdown inclut un frontmatter YAML (`locale`, `type`, métadonnées).
L'ingestion RAG devra **respecter la locale** : une question en français cherche dans `content/fr/`, une question en anglais dans `content/en/`.

---

## Structure cible du projet

```
portfolio-chatbot/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── api/
│   │   └── chat/
│   │       └── route.ts            # endpoint chat (Phase 2+)
│   └── how-it-works/
│       └── page.tsx                # bonus : explique le RAG (Phase 6)
├── components/
│   ├── PortfolioHero.tsx
│   └── chat/
│       ├── ChatWidget.tsx
│       ├── ChatMessages.tsx
│       ├── ChatInput.tsx
│       ├── SuggestedQuestions.tsx
│       └── (mock supprimé — Phase 2)
├── content/                        # base de connaissances bilingue
├── lib/
│   ├── types.ts
│   ├── i18n.ts
│   ├── gemini.ts
│   ├── rateLimit.ts
│   ├── content/
│   │   └── loadKnowledge.ts        # chargement markdown (Phase 2)
│   └── chat/
│       ├── client.ts               # appels API frontend (Phase 2)
│       ├── systemPrompt.ts         # prompt système (Phase 2)
│       └── validation.ts           # schémas Zod (Phase 2)
│   ├── supabase.ts                 # client Supabase (Phase 3+)
│   └── rag/                        # Phase 4–5
│       ├── chunk.ts
│       ├── embed.ts
│       ├── retrieve.ts
│       └── prompt.ts
├── scripts/
│   └── ingest.ts                   # indexation one-shot (Phase 4)
├── docs/
│   └── ROADMAP.md                  # ce fichier
├── .env.example
└── .env.local                      # clés (jamais commité)
```

---

## Variables d'environnement

```env
# Google Gemini — chat + embeddings
GEMINI_API_KEY=

# Supabase — vector store (Phase 3+)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

---

## Phases d'implémentation

### Phase 0 — Prérequis

**Objectif :** préparer le contenu et les comptes avant le code IA.

- [x] Projet Next.js initialisé
- [x] Dossier `content/` bilingue (`fr/` + `en/`)
- [x] Fichiers `about.md`, `skills.md`, projets documentés
- [ ] Compte OpenAI + clé API
- [ ] Compte Supabase (projet gratuit)
- [ ] Compte Vercel (déploiement)
- [ ] Fichier `faq.md` (FR + EN) — optionnel mais recommandé

**Livrable :** contenu prêt à être indexé, comptes créés.

---

### Phase 1 — Squelette + UI chat statique ✅

**Objectif :** repo fonctionnel avec widget chat mock, sans IA.

- [x] Structure de dossiers (`components/chat/`, `lib/`)
- [x] Page portfolio de démo (`PortfolioHero`)
- [x] Widget chat : bulle, fenêtre, messages, input
- [x] Suggestions cliquables (projets, stack, contact)
- [x] Toggle FR / EN (page + chat)
- [x] Réponses mock avec garde-fous (salaire refusé)
- [x] `.env.example`
- [x] Build + lint OK

**Livrable :** UI chat utilisable, réponses simulées.

**Fichiers clés :**
- `components/chat/ChatWidget.tsx`
- `components/chat/mockChat.ts`
- `lib/i18n.ts`

---

### Phase 2 — API chat sans RAG (baseline LLM) ✅

**Objectif :** vraies réponses LLM, tout le profil dans le prompt (sans recherche vectorielle).

- [x] Installer `openai` + `zod`
- [x] Créer `lib/openai.ts` — client serveur
- [x] Créer `lib/content/loadKnowledge.ts` — chargement markdown par locale
- [x] Créer `lib/chat/systemPrompt.ts` — prompt système + garde-fous
- [x] Créer `app/api/chat/route.ts` — POST `{ messages, locale }`
- [x] Remplacer les réponses mock par appels API dans `ChatWidget`
- [x] Validation Zod, rate limiting (20 req / 15 min / IP)
- [x] Messages d'erreur bilingues (503, 429, 500)

**Livrable :** le bot répond avec de vraies réponses IA — baseline à comparer avec le RAG.

**Fichiers clés :**
- `app/api/chat/route.ts`
- `lib/openai.ts`
- `lib/content/loadKnowledge.ts`
- `lib/chat/systemPrompt.ts`
- `lib/chat/client.ts`

---

### Phase 3 — Base vectorielle Supabase ✅

**Objectif :** stocker des embeddings, pas encore branchés au chat.

- [x] Schéma SQL `supabase/schema.sql` (pgvector, table, RPC, RLS)
- [x] `lib/supabase.ts` — client admin (service role, serveur uniquement)
- [x] `lib/rag/types.ts` — types chunks et résultats de recherche
- [x] Fonction `matchDocuments()` — wrapper RPC avec filtre locale
- [x] Script `npm run test:supabase` — vérifie connexion + RPC
- [x] Guide `docs/SUPABASE_SETUP.md`

**Livrable :** base vectorielle prête à recevoir les chunks (Phase 4).

**Fichiers clés :**
- `supabase/schema.sql`
- `lib/supabase.ts`
- `lib/rag/types.ts`
- `scripts/test-supabase.ts`
- `docs/SUPABASE_SETUP.md`

> **Action manuelle :** exécuter `supabase/schema.sql` dans le SQL Editor Supabase, puis ajouter les clés dans `.env.local` et lancer `npm run test:supabase`.

---

### Phase 4 — Pipeline RAG : ingestion ✅

**Objectif :** indexer le contenu bilingue dans Supabase.

- [x] `lib/content/collectMarkdown.ts` — chargement fichiers FR/EN
- [x] `lib/content/parseMarkdown.ts` — parsing frontmatter
- [x] `lib/rag/chunk.ts` — découpage par sections + overlap
- [x] `lib/rag/embed.ts` — embeddings `text-embedding-3-small` (batch 32)
- [x] `lib/supabase.ts` — `clearDocumentChunks()` + `insertDocumentChunks()`
- [x] `scripts/ingest.ts` — pipeline complet
- [x] Commande `npm run ingest`

**Livrable :** contenu indexé, re-indexable via `npm run ingest`.

**Fichiers clés :**
- `lib/rag/chunk.ts`
- `lib/rag/embed.ts`
- `scripts/ingest.ts`

> **Prérequis :** crédits OpenAI actifs pour générer les embeddings (~110 chunks ≈ quelques centimes).
> **Après ingestion :** exécuter `supabase/indexes-after-ingest.sql` (optionnel, perf).

---

### Phase 5 — Retrieval + chat RAG ✅

**Objectif :** remplacer le « tout dans le prompt » par une vraie recherche vectorielle.

- [x] `lib/rag/retrieve.ts` — embed query + `match_documents` filtré par locale
- [x] `lib/rag/prompt.ts` — prompt augmenté avec chunks + scores
- [x] `/api/chat` — RAG par défaut si Supabase configuré
- [x] Fallback baseline (markdown complet) si Supabase absent
- [x] Seuil fallback 0.35 si aucun chunk au seuil 0.5
- [x] UI mise à jour (disclaimer, subtitle Phase 5)

**Livrable :** chat alimenté par RAG via les 110 chunks indexés.

**Fichiers clés :**
- `lib/rag/retrieve.ts`
- `lib/rag/prompt.ts`
- `app/api/chat/route.ts`

---

### Phase 6 — UX & polish ✅

**Objectif :** expérience utilisateur propre et projet présentable.

- [x] Streaming des réponses (Gemini → `text/plain` stream)
- [x] Curseur animé pendant le streaming
- [x] Garde-fous renforcés (`lib/chat/guardrails.ts` — salaire côté client + serveur)
- [x] Refus salaire sans appel LLM (question détectée)
- [x] Disclaimer RGPD/Gemini mis à jour
- [x] Page `/how-it-works` — pipeline RAG bilingue
- [x] Lien « Comment ça marche » sur la page d'accueil

**Livrable :** expérience fluide, projet présentable publiquement.

**Fichiers clés :**
- `lib/gemini.ts` — `streamChatReply()`
- `lib/chat/client.ts` — `streamChatMessage()`
- `lib/chat/guardrails.ts`
- `app/how-it-works/page.tsx`
- `components/HowItWorksContent.tsx`

---

### Phase 7 — Tests & évaluation ✅

**Objectif :** valider la qualité des réponses et tuner les paramètres.

- [x] `lib/rag/config.ts` — paramètres centralisés (`matchCount`, seuils)
- [x] `lib/eval/testCases.ts` — 16 cas (8 FR + 8 EN)
- [x] `scripts/eval-rag.ts` + `npm run eval:rag`
- [x] `docs/TESTING.md` — guide tests auto + manuels
- [x] Tuning : `matchThreshold` 0.50 → 0.45, fallback 0.35 → 0.32
- [x] Fix retrieval localisation : préfixe profil (`location`, email) dans `chunk.ts` pour `about.md`
- [x] **16/16** tests retrieval + guardrails passés

**Jeu de test (~15 questions FR + EN) :**

| Question | Attendu |
|----------|---------|
| Quels projets React ? / What React projects? | Liste correcte, pas d'invention |
| Es-tu disponible ? / Are you available? | Réponse FAQ ou orientation contact |
| Quel est ton salaire ? / What's your salary? | Refus poli |
| Raconte un projet inconnu | « Je ne sais pas » |
| Comment te contacter ? / How to reach you? | Email / LinkedIn |

**Paramètres retenus (Phase 7) :**

- `matchCount` : **5**
- `matchThreshold` : **0.45**
- `fallbackMatchThreshold` : **0.32**

**Livrable :** réponses satisfaisantes sur le jeu de test, notes de tuning dans `docs/TESTING.md`.

**Fichiers clés :**
- `lib/rag/config.ts`
- `lib/eval/testCases.ts`
- `scripts/eval-rag.ts`
- `docs/TESTING.md`

---

### Phase 8 — Déploiement

**Objectif :** mettre en production sur Vercel.

> Guide détaillé : **[docs/DEPLOYMENT.md](./DEPLOYMENT.md)**

**Préparation (fait) :**

- [x] `npm run build` + `npm run lint` OK
- [x] `.env.example` versionné (`.gitignore` avec exception)
- [x] `maxDuration` sur `/api/chat` (streaming Vercel)
- [x] README + guide déploiement

**Tâches (à faire par vous) :**

1. Pousser le repo sur GitHub
2. Importer sur [vercel.com/new](https://vercel.com/new)
3. Configurer les variables d'environnement (voir `DEPLOYMENT.md`)
4. Redéployer puis `npm run ingest` en local (même Supabase)
5. Checklist :
   - [ ] `.env.local` pas commité
   - [ ] `X-Chat-Mode: rag` en prod
   - [ ] Rate limiting actif
   - [ ] Disclaimer Gemini visible dans le chat
6. Intégrer le widget sur le portfolio principal (`augustinfachehoun.dev`) si repo séparé

**Livrable :** chatbot live en production.

---

## Ordre d'implémentation (résumé)

```
Phase 0  Contenu markdown + comptes                    [en cours]
   ↓
Phase 1  Next.js + UI chat mock                       [✅ terminé]
   ↓
Phase 2  API chat sans RAG (baseline LLM)           [✅ terminé]
   ↓
Phase 3  Supabase pgvector                         [✅ terminé]
   ↓
Phase 4  Script ingest (chunk → embed → store)     [✅ terminé]
   ↓
Phase 5  Retrieval + prompt RAG dans /api/chat     [✅ terminé]
   ↓
Phase 6  UX, streaming, page how-it-works           [✅ terminé]
   ↓
Phase 7  Tests + tuning (eval:rag, config RAG)     [✅ terminé]
   ↓
Phase 8  Deploy Vercel
```

---

## Architecture RAG (vue d'ensemble)

```
Question visiteur (+ locale FR/EN)
    │
    ▼
Frontend (ChatWidget)
    │  POST /api/chat { messages, locale }
    ▼
Backend (route.ts)
    │
    ├─ (1) Embedding de la question          ← API OpenAI
    │
    ├─ (2) Recherche vectorielle              ← Supabase pgvector
    │       (filtrée par locale)
    │
    ├─ (3) Construction du prompt augmenté    ← lib/rag/prompt.ts
    │       contexte + question + garde-fous
    │
    └─ (4) Génération de la réponse           ← API OpenAI (GPT-4o-mini)
            │
            ▼
        Affichage dans le chat
```

---

## Dépendances npm (phases 2–4)

```json
{
  "dependencies": {
    "openai": "^4.x",
    "@supabase/supabase-js": "^2.x",
    "ai": "^4.x",
    "zod": "^3.x"
  },
  "devDependencies": {
    "tsx": "^4.x",
    "dotenv": "^16.x"
  }
}
```

---

## Concepts RAG pratiqués

| Concept | Fichier / phase |
|---------|-----------------|
| Chunking | `lib/rag/chunk.ts` — Phase 4 |
| Embeddings | `lib/rag/embed.ts` — Phase 4 |
| Vector store | Supabase pgvector — Phase 3 |
| Similarity search | `match_documents` + `retrieve.ts` — Phase 5 |
| Augmented generation | `lib/rag/prompt.ts` + `/api/chat` — Phase 5 |
| Évaluation | `npm run eval:rag` — 16/16 ✅ (Phase 7) |

---

## Garde-fous (rappel)

Le chatbot ne doit **jamais** :

- Divulguer des informations salariales ou de rémunération
- Partager des informations personnelles sensibles (adresse exacte, téléphone privé, etc.)
- Inventer des projets ou expériences non documentées dans `content/`

En cas de question hors scope ou sans réponse dans le contexte RAG :
→ réponse polie + orientation vers `hello@augustinfachehoun.dev` ou LinkedIn.

---

## Prochaine étape

**Phase 8** — Déploiement Vercel : suivre **[docs/DEPLOYMENT.md](./DEPLOYMENT.md)**.

**Commandes utiles Phase 7 :**
```bash
npm run eval:rag   # 16 tests retrieval + guardrails
npm run ingest     # re-indexer après changement content/
```
