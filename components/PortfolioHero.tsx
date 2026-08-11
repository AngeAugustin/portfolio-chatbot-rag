"use client";

import Link from "next/link";
import { useState } from "react";

import { LocaleToggleFlags } from "@/components/LocaleFlag";
import { getUi } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

export function PortfolioHero() {
  const [locale, setLocale] = useState<Locale>("fr");
  const text = getUi(locale);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-20 sm:py-28">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-medium uppercase tracking-widest text-glow">
          Portfolio + RAG
        </p>
        <button
          type="button"
          onClick={() => setLocale((current) => (current === "fr" ? "en" : "fr"))}
          className="rounded-lg border border-border px-3 py-1.5 text-base leading-none transition hover:bg-muted"
          aria-label={text.language}
          title={text.language}
        >
          <LocaleToggleFlags locale={locale} />
        </button>
      </div>

      <div className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          {text.pageTitle}
        </h1>
        <p className="text-xl text-glow">{text.pageSubtitle}</p>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {text.pageDescription}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            fr: "14 projets documentés",
            en: "14 documented projects",
          },
          {
            fr: "Contenu bilingue FR / EN",
            en: "Bilingual FR / EN content",
          },
          {
            fr: "Assistant IA + RAG live",
            en: "Live AI assistant + RAG",
          },
        ].map((item) => (
          <div
            key={item.fr}
            className="rounded-xl border border-border bg-muted px-4 py-3 text-sm text-foreground"
          >
            {item[locale]}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {locale === "fr"
            ? "Ouvrez le chat en bas à droite pour poser vos questions."
            : "Open the chat in the bottom-right corner to ask your questions."}
        </p>
        <Link
          href="/how-it-works"
          className="inline-flex items-center justify-center rounded-lg border border-border bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition hover:bg-secondary"
        >
          {text.howItWorksLink}
        </Link>
      </div>
    </div>
  );
}
