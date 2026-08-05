import { LoadingStep } from "@/types";

export const loadingSteps: LoadingStep[] = [
  { progress: "25%", text: "Menganalisis ide produk & konteks..." },
  { progress: "55%", text: "Menyusun User Stories & MVP features..." },
  { progress: "85%", text: "Merancang Tech Stack & Data Schema..." },
  { progress: "100%", text: "Membuat dokumen Markdown PRD..." },
];

export const sampleIdea =
  "Aplikasi tracking pengeluaran harian, bisa input lewat WhatsApp, ada dashboard ringkasan bulanan, dan sistem pengingat budget otomatis.";