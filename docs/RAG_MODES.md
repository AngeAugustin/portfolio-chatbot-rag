# Modes du chatbot — RAG vs Baseline

Ce document explique les **deux modes** de fonctionnement de `/api/chat` et comment vérifier lequel est actif.

---

## Vue d'ensemble

Le chatbot peut répondre de **deux manières différentes** selon la configuration :

| Mode | Phase | Quand il s'active |
|------|-------|-------------------|
| **RAG** | Phase 5 | Supabase configuré (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) |
| **Baseline** | Phase 2 | Supabase **non** configuré (plan B) |

Dans un setup normal (Supabase + ingestion faite), c'est le **mode RAG** qui tourne.

---

## Mode RAG (Phase 5) — recommandé

C'est le fonctionnement prévu une fois le pipeline complet en place.

```
Question utilisateur
    │
    ▼
Embedding de la question (Gemini)
    │
    ▼
Recherche vectorielle (Supabase pgvector)
    → top 5 chunks les plus pertinents
    → filtrés par locale (fr / en)
    │
    ▼
Prompt système + chunks récupérés
    │
    ▼
Génération de la réponse (Gemini)
```

### Avantages

- **Plus précis** — le modèle ne voit que le contexte pertinent
- **Moins d'hallucinations** — consigne de répondre uniquement à partir du contexte
- **Plus rapide / moins cher** — prompt plus petit (5 chunks vs 28 fichiers)

### Fichiers impliqués

- `lib/rag/retrieve.ts` — embedding + recherche
- `lib/rag/prompt.ts` — construction du prompt augmenté
- `lib/supabase.ts` — appel RPC `match_documents`
- `app/api/chat/route.ts` — orchestration

### Prérequis

- Variables Supabase dans `.env.local`
- Table `document_chunks` peuplée (`npm run ingest`)

---

## Mode Baseline (Phase 2) — plan B

Si Supabase n'est **pas** configuré, l'API retombe automatiquement sur la baseline.

```
Question utilisateur
    │
    ▼
Chargement de TOUT le markdown
    (content/fr/ ou content/en/ — about, skills, 14 projets…)
    │
    ▼
Prompt système + intégralité du contenu
    │
    ▼
Génération de la réponse (Gemini)
```

### Caractéristiques

- **Pas de recherche vectorielle** — tout le profil est injecté dans le prompt
- **Pas besoin de Supabase** — utile en dev minimal ou si la DB est indisponible
- **Plus lourd** — contexte long, risque d'hallucinations plus élevé

### Fichiers impliqués

- `lib/content/loadKnowledge.ts` — charge tous les fichiers markdown
- `lib/chat/systemPrompt.ts` — prompt système avec garde-fous
- `app/api/chat/route.ts` — branche `else` si `!isSupabaseConfigured()`

---

## Comparaison

| Critère | RAG (Phase 5) | Baseline (Phase 2) |
|---------|---------------|---------------------|
| Contexte envoyé au LLM | 3–5 chunks pertinents | Tout le markdown (~28 fichiers) |
| Supabase requis | Oui | Non |
| Ingestion (`npm run ingest`) | Oui | Non |
| Précision | Meilleure | Variable |
| Coût / latence API | Plus faible | Plus élevé |
| Cas d'usage | Production | Dev sans Supabase, fallback |

---

## Comment vérifier le mode actif

### 1. Header HTTP de la réponse

Dans les **DevTools** du navigateur → onglet **Network** → requête `POST /api/chat` → **Response Headers** :

| Header | Valeur | Signification |
|--------|--------|---------------|
| `X-Chat-Mode` | `rag` | Mode RAG actif ✅ |
| `X-Chat-Mode` | `baseline` | Fallback Phase 2 |

### 2. Variables d'environnement

Mode RAG si **les deux** sont définies dans `.env.local` :

```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

Sinon → baseline.

### 3. Chunks indexés

```bash
npm run test:supabase
```

Doit afficher `document_chunks rows: 110` (ou > 0) pour que le RAG ait du contenu à chercher.

---

## Logique dans le code

Extrait de `app/api/chat/route.ts` :

```typescript
if (isSupabaseConfigured()) {
  // Mode RAG
  const chunks = await retrieveRelevantChunks(lastUserMessage, locale);
  systemPrompt = buildRagSystemPrompt(locale, chunks);
} else {
  // Mode Baseline (plan B)
  const knowledgeBase = await loadKnowledgeBase(locale);
  systemPrompt = buildSystemPrompt(locale, knowledgeBase);
}
```

Le fallback baseline est une **sécurité** : le chat reste utilisable même sans Supabase. Ce n'est **pas** le comportement attendu en production une fois l'ingestion faite.

---

## FAQ

### Le chat répond mal — suis-je en RAG ?

1. Vérifie `X-Chat-Mode: rag` dans Network
2. Vérifie que `npm run ingest` a bien indexé les chunks
3. Passe à la Phase 7 (tuning : `top_k`, `match_threshold`)

### Puis-je forcer le mode baseline ?

Retire temporairement `SUPABASE_URL` ou `SUPABASE_SERVICE_ROLE_KEY` de `.env.local` et redémarre le serveur. Non recommandé en prod.

### Après une mise à jour du contenu ?

Relance `npm run ingest` pour ré-indexer Supabase. Le mode RAG utilisera les nouveaux chunks automatiquement.

---

## Voir aussi

- [ROADMAP.md](./ROADMAP.md) — phases d'implémentation
- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) — configuration Supabase
- [GEMINI_SETUP.md](./GEMINI_SETUP.md) — configuration Gemini
