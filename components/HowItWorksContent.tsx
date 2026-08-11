"use client";

import Link from "next/link";
import { useState } from "react";

import { LocaleToggleFlags } from "@/components/LocaleFlag";
import { getUi } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

const content = {
  fr: {
    title: "Comment fonctionne ce chatbot ?",
    subtitle: "Pipeline RAG (Retrieval-Augmented Generation)",
    back: "← Retour au portfolio",
    intro:
      "Cet assistant répond à partir du profil public d'Augustin FACHEHOUN. Il combine recherche vectorielle et génération de texte via Google Gemini.",
    steps: [
      {
        title: "1. Question du visiteur",
        body: "Le visiteur pose une question en français ou en anglais via le widget chat.",
      },
      {
        title: "2. Embedding de la question",
        body: "La question est transformée en vecteur numérique (Gemini gemini-embedding-001, 1536 dimensions).",
      },
      {
        title: "3. Recherche vectorielle",
        body: "Supabase pgvector retrouve les 5 passages les plus pertinents dans 110 chunks indexés, filtrés par locale (fr/en).",
      },
      {
        title: "4. Prompt augmenté",
        body: "Seuls les chunks pertinents sont injectés dans le prompt système — pas tout le markdown.",
      },
      {
        title: "5. Génération Gemini",
        body: "Gemini 2.5 Flash produit une réponse en streaming, avec garde-fous (pas de salaire, pas d'invention).",
      },
    ],
    stackTitle: "Stack technique",
    stack: [
      "Next.js 16 — frontend + API routes",
      "Google Gemini — chat + embeddings",
      "Supabase pgvector — base vectorielle",
      "Contenu bilingue — content/fr/ + content/en/",
    ],
    ingestTitle: "Indexation",
    ingestBody:
      "Le contenu markdown est découpé en chunks, embeddé et stocké via npm run ingest. Relancer après chaque mise à jour du profil.",
    modesLink: "En savoir plus sur les modes RAG vs baseline → docs/RAG_MODES.md",
  },
  en: {
    title: "How does this chatbot work?",
    subtitle: "RAG pipeline (Retrieval-Augmented Generation)",
    back: "← Back to portfolio",
    intro:
      "This assistant answers from Augustin FACHEHOUN's public profile. It combines vector search and text generation via Google Gemini.",
    steps: [
      {
        title: "1. Visitor question",
        body: "The visitor asks a question in French or English through the chat widget.",
      },
      {
        title: "2. Question embedding",
        body: "The question is converted to a numeric vector (Gemini gemini-embedding-001, 1536 dimensions).",
      },
      {
        title: "3. Vector search",
        body: "Supabase pgvector finds the 5 most relevant passages among 110 indexed chunks, filtered by locale (fr/en).",
      },
      {
        title: "4. Augmented prompt",
        body: "Only relevant chunks are injected into the system prompt — not the entire markdown corpus.",
      },
      {
        title: "5. Gemini generation",
        body: "Gemini 2.5 Flash streams the answer with guardrails (no salary, no fabrication).",
      },
    ],
    stackTitle: "Tech stack",
    stack: [
      "Next.js 16 — frontend + API routes",
      "Google Gemini — chat + embeddings",
      "Supabase pgvector — vector store",
      "Bilingual content — content/fr/ + content/en/",
    ],
    ingestTitle: "Indexing",
    ingestBody:
      "Markdown content is chunked, embedded, and stored via npm run ingest. Re-run after profile updates.",
    modesLink: "Learn more about RAG vs baseline modes → docs/RAG_MODES.md",
  },
} as const;

export function HowItWorksContent() {
  const [locale, setLocale] = useState<Locale>("fr");
  const text = content[locale];
  const ui = getUi(locale);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-16 sm:py-20">
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-sm text-glow transition hover:text-primary"
        >
          {text.back}
        </Link>
        <button
          type="button"
          onClick={() => setLocale((current) => (current === "fr" ? "en" : "fr"))}
          className="rounded-lg border border-border px-3 py-1.5 text-base leading-none transition hover:bg-muted"
          aria-label={ui.language}
          title={ui.language}
        >
          <LocaleToggleFlags locale={locale} />
        </button>
      </div>

      <header className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-widest text-glow">
          {text.subtitle}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {text.title}
        </h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          {text.intro}
        </p>
      </header>

      <ol className="space-y-4">
        {text.steps.map((step) => (
          <li
            key={step.title}
            className="rounded-xl border border-border bg-muted p-5"
          >
            <h2 className="font-semibold text-foreground">
              {step.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {step.body}
            </p>
          </li>
        ))}
      </ol>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">
          {text.stackTitle}
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {text.stack.map((item) => (
            <li
              key={item}
              className="rounded-lg border border-border px-4 py-3 text-sm text-foreground"
            >
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-border bg-accent p-5">
        <h2 className="font-semibold text-accent-foreground">
          {text.ingestTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {text.ingestBody}
        </p>
      </section>

      <pre className="overflow-x-auto rounded-xl border border-border bg-forest p-4 text-xs leading-relaxed text-forest-foreground">
{`Visiteur → ChatWidget → POST /api/chat
              ↓
         embedQuery (Gemini)
              ↓
    match_documents (Supabase, locale)
              ↓
         buildRagSystemPrompt
              ↓
    streamChatReply (Gemini 2.5 Flash)
              ↓
         Réponse streamée`}
      </pre>
    </div>
  );
}
