import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { ChatWidget } from "@/components/chat/ChatWidget";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Augustin FACHEHOUN — Portfolio Chatbot",
  description:
    "Interactive portfolio with an AI assistant powered by RAG. Ask about projects, skills, and experience.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <ChatWidget />
      </body>
    </html>
  );
}
