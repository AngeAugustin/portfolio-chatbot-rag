# Google Gemini — configuration

## 1. Obtenir une clé API

1. Va sur [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Crée une clé API
3. Ajoute-la dans `.env.local` :

```env
GEMINI_API_KEY=AIza...
# Optionnel si le modèle par défaut ne convient pas :
# GEMINI_CHAT_MODEL=gemini-2.5-flash
```

## 2. Modèles utilisés

| Usage | Modèle | Fichier |
|-------|--------|---------|
| Chat | `gemini-2.5-flash` (configurable via `GEMINI_CHAT_MODEL`) | `lib/gemini.ts` |
| Embeddings (ingest) | `gemini-embedding-001` | `lib/rag/embed.ts` |

Embeddings configurés en **1536 dimensions** (`outputDimensionality: 1536`) pour rester compatible avec Supabase `vector(1536)`.

## 3. Variables d'environnement

Remplace `OPENAI_API_KEY` par `GEMINI_API_KEY` dans `.env.local` :

```env
GEMINI_API_KEY=AIza...
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

## 4. Tester

```bash
# Chat (serveur dev)
npm run dev

# Ingestion RAG
npm run ingest
```

## Tier gratuit

Gemini free tier : **~100 requêtes d'embedding par minute** (chaque chunk = 1 requête).

Pour 110 chunks, l'ingestion prend ~2 minutes avec pauses automatiques. Si tu vois une erreur 429, attends 1 minute et relance :

```bash
npm run ingest
```

Consulte [ai.google.dev/pricing](https://ai.google.dev/pricing) pour les limites actuelles.

## Migration depuis OpenAI

- `lib/openai.ts` → supprimé, remplacé par `lib/gemini.ts`
- Supabase **inchangé** (1536 dims conservées)
- Relancer `npm run ingest` après migration pour ré-indexer avec Gemini
