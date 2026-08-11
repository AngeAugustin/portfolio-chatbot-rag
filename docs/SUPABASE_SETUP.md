# Supabase — Phase 3 setup

Guide pour configurer la base vectorielle pgvector utilisée par le RAG.

## 1. Créer un projet Supabase

1. Va sur [supabase.com](https://supabase.com) et crée un projet (plan gratuit suffit).
2. Récupère les bonnes clés dans **Settings → API** :

| Ce que Supabase affiche | Variable pour ce projet | Usage |
|-------------------------|-------------------------|-------|
| **Project URL** | `SUPABASE_URL` | URL du projet |
| **service_role** (secret, bouton Reveal) | `SUPABASE_SERVICE_ROLE_KEY` | Scripts + API serveur ✅ |
| **publishable** / **anon** (clé publique) | ❌ **Ne pas utiliser ici** | Client navigateur uniquement |

> Supabase peut te montrer `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — ce sont les clés **publiques** pour le frontend. Notre RAG passe par le **serveur** (ingestion, recherche vectorielle) : il faut la clé **`service_role`**, jamais exposée au navigateur.

> ⚠️ La **service_role key** bypass le RLS — ne la mets **jamais** dans une variable `NEXT_PUBLIC_*`.

## 2. Variables d'environnement

Ajoute dans `.env.local` (sans préfixe `NEXT_PUBLIC_`) :

```env
SUPABASE_URL=https://glctoaaacrzwisrfziqd.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # Settings → API → service_role → Reveal
```

Exemple de ce qu'il **ne faut pas** utiliser pour l'ingestion / le RAG :

```env
# ❌ Clé publishable — insuffisante (RLS bloque l'accès à document_chunks)
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

## 3. Exécuter le schéma SQL

1. Ouvre **Supabase → SQL Editor → New query**
2. Copie-colle le contenu de [`supabase/setup-complete.sql`](../supabase/setup-complete.sql)
3. Clique **Run**
4. Si besoin : **Settings → API → Reload schema cache**

> **En cas d'erreur RPC** (`relation "document_chunks" does not exist`) : la table et la fonction ne sont pas synchronisées. Relance `setup-complete.sql` en entier — ne lance pas seulement `match-documents.sql` sans la table.

Fichiers SQL disponibles :

| Fichier | Quand l'utiliser |
|---------|------------------|
| `setup-complete.sql` | **Première install** (recommandé) |
| `schema.sql` | Table + RPC sans index embedding |
| `match-documents.sql` | Recréer uniquement la RPC (table déjà OK) |
| `indexes-after-ingest.sql` | Après `npm run ingest` (Phase 4) |

Cela crée :

- l'extension `vector` (pgvector)
- la table `document_chunks`
- les index (métadonnées + embeddings)
- la fonction RPC `match_documents` (filtrable par `locale`)
- le RLS activé (aucune policy publique)

## 4. Vérifier la connexion

```bash
npm run test:supabase
```

Résultat attendu :

```
✅ Connected to Supabase
   document_chunks rows: 0
✅ match_documents RPC is available
ℹ️  Table is empty — run npm run ingest in Phase 4
```

## Schéma `document_chunks`

| Colonne | Type | Description |
|---------|------|-------------|
| `id` | uuid | Identifiant unique |
| `content` | text | Texte du chunk |
| `metadata` | jsonb | `{ locale, source, section, type }` |
| `embedding` | vector(1536) | Vecteur Gemini `gemini-embedding-001` |
| `created_at` | timestamptz | Date d'indexation |

## Fonction `match_documents`

Paramètres :

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `query_embedding` | vector(1536) | — | Embedding de la question |
| `match_count` | int | 5 | Nombre de chunks retournés |
| `match_threshold` | float | 0.5 | Seuil de similarité (0–1) |
| `filter_locale` | text | null | `"fr"` ou `"en"` pour filtrer |

Utilisée en **Phase 5** par `lib/supabase.ts` → `matchDocuments()`.

## Dépannage

| Erreur | Solution |
|--------|----------|
| `relation "document_chunks" does not exist` | Exécute `supabase/schema.sql` |
| `function match_documents does not exist` | Exécute `supabase/match-documents.sql` |
| `Invalid API key` | Vérifie `SUPABASE_SERVICE_ROLE_KEY` (pas la anon key) |
| Script SQL s'arrête à l'index IVFFlat | Normal si table vide — utilise `indexes-after-ingest.sql` après Phase 4 |
