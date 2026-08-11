import { HowItWorksContent } from "@/components/HowItWorksContent";

export const metadata = {
  title: "How it works — Portfolio Chatbot RAG",
  description:
    "Learn how the portfolio chatbot uses RAG with Gemini and Supabase pgvector.",
};

export default function HowItWorksPage() {
  return (
    <main className="min-h-full bg-background">
      <HowItWorksContent />
    </main>
  );
}
