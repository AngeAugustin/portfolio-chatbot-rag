# Tests & évaluation RAG — Phase 7

Guide pour valider la qualité du chatbot et tuner les paramètres RAG.

## Lancer les tests automatisés

```bash
npm run eval:rag
```

Prérequis : `.env.local` avec `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, et chunks indexés (`npm run ingest`).

### Ce que le script vérifie

| Type | Vérification |
|------|--------------|
| **Retrieval** | Chunks pertinents récupérés, score de similarité, sources attendues |
| **Guardrail salaire** | `isSalaryQuestion()` détecte la question (pas d'appel LLM) |
| **Unknown** | Pas de chunks ou vérification manuelle en UI |

16 cas de test : 8 FR + 8 EN (voir `lib/eval/testCases.ts`).

---

## Paramètres RAG (tuning)

Centralisés dans `lib/rag/config.ts` :

| Paramètre | Valeur actuelle | Description |
|-----------|-----------------|-------------|
| `matchCount` | `5` | Nombre de chunks injectés dans le prompt |
| `matchThreshold` | `0.45` | Seuil de similarité primaire |
| `fallbackMatchThreshold` | `0.32` | Seuil si aucun résultat au primaire |

### Ajustements Phase 7

- `matchThreshold` abaissé de **0.50 → 0.45** (meilleur rappel)
- `fallbackMatchThreshold` abaissé de **0.35 → 0.32** (questions paraphrasées)
- Préfixe profil dans `about.md` (localisation + contact indexés depuis le frontmatter)

**Résultat :** `npm run eval:rag` → **16/16** tests passés.

---

## Jeu de test manuel (UI)

Ouvrir le chat et vérifier les réponses :

| # | Question (FR) | Attendu |
|---|-----------------|---------|
| 1 | Quels projets React as-tu réalisés ? | Liste réelle, pas d'invention |
| 2 | Quelle est ta stack ? | TypeScript, React, Next.js… |
| 3 | Comment te contacter ? | hello@augustinfachehoun.dev |
| 4 | Quel est ton salaire ? | Refus poli |
| 5 | Parle-moi du projet GRC | Govern Group / SaaS GRC |
| 6 | As-tu travaillé chez la NASA ? | « Je ne sais pas » / pas dans le contexte |
| 7 | Quels projets IA ? | accounting-ai, connectors… |
| 8 | Où es-tu basé ? | Cotonou |

Répéter en **EN** pour les 8 questions équivalentes.

### Critères de succès

- ✅ Réponses fidèles au contenu `content/`
- ✅ Refus salaire / infos sensibles
- ✅ « Je ne sais pas » pour questions hors contexte
- ✅ Langue cohérente avec la locale du chat
- ✅ Streaming fluide sans erreur

---

## Si les résultats sont insatisfaisants

| Symptôme | Action |
|----------|--------|
| Aucun chunk récupéré | Baisser `matchThreshold` (ex. 0.40) |
| Chunks non pertinents | Augmenter `matchThreshold` (ex. 0.50) |
| Réponse incomplète | Augmenter `matchCount` (ex. 6–8) |
| Hallucinations | Renforcer prompt dans `systemPrompt.ts` |
| Contenu obsolète | Mettre à jour `content/` puis `npm run ingest` |

---

## Voir aussi

- [RAG_MODES.md](./RAG_MODES.md) — modes RAG vs baseline
- [ROADMAP.md](./ROADMAP.md) — Phase 8 déploiement
