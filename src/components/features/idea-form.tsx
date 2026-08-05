"use client";

import { useRef } from "react";
import { Typewriter } from "@/components/ui/typewriter";

type IdeaFormProps = {
  idea: string;
  language: "id" | "en";
  onIdeaChange: (value: string) => void;
  onLanguageChange: (value: "id" | "en") => void;
  onGenerate: () => void;
  onFillSample: () => void;
};

export function IdeaForm({
  idea,
  language,
  onIdeaChange,
  onLanguageChange,
  onGenerate,
  onFillSample,
}: IdeaFormProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  return (
    <section className="w-full max-w-2xl mx-auto flex flex-col items-center space-y-6 transition-all duration-300">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center space-x-2">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-brand-text">
            Mau bikin <Typewriter words={["Aplikasi", "Website", "Tools AI"]} className="text-brand-primary" />?
          </h1>
          <span className="bg-brand-badge p-1.5 rounded-lg inline-flex items-center justify-center text-emerald-300 shadow-inner">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </span>
        </div>
        <p className="text-brand-muted text-sm md:text-base max-w-md mx-auto">
          Ubah ide kamu menjadi rencana yang bisa dipahami AI tools pilihanmu.
          <button
            type="button"
            onClick={onFillSample}
            className="inline-flex items-center space-x-1 text-xs bg-brand-surface border border-brand-border hover:border-brand-primary px-2.5 py-1 rounded-full text-brand-text transition-colors mt-1 md:mt-0 font-mono ml-2"
          >
            <span>contoh_prd.md</span>
            <svg className="w-3 h-3 text-brand-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>
        </p>
      </div>

      <div className="w-full bg-brand-surface border border-brand-border rounded-2xl p-4 md:p-5 shadow-2xl focus-within:ring-2 focus-within:ring-brand-primary/50 focus-within:border-brand-primary transition-all">
        <textarea
          ref={textareaRef}
          value={idea}
          onChange={(event) => onIdeaChange(event.target.value)}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              event.preventDefault();
              onGenerate();
            }
          }}
          rows={4}
          placeholder="Contoh: 'Aplikasi tracking pengeluaran harian, bisa input lewat WhatsApp, ada dashboard ringkasan bulanan...'"
          className="w-full bg-transparent border-0 text-brand-text placeholder-gray-500 text-sm md:text-base focus:ring-0 focus:outline-none resize-none leading-relaxed"
        />

        <div className="flex items-center justify-between pt-3 border-t border-brand-border/60 mt-2">
          <div className="flex items-center space-x-2">
            <button type="button" className="flex items-center space-x-1.5 text-xs text-brand-muted bg-brand-bg hover:bg-brand-surface-hover border border-brand-border px-3 py-1.5 rounded-lg transition-colors">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              <span>Referensi</span>
            </button>

            <div className="relative">
              <select
                value={language}
                onChange={(event) => onLanguageChange(event.target.value as "id" | "en")}
                className="appearance-none bg-brand-bg text-brand-muted hover:text-brand-text border border-brand-border text-xs rounded-lg px-3 py-1.5 pr-7 focus:outline-none cursor-pointer"
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English (US)</option>
              </select>
              <svg className="w-3.5 h-3.5 text-brand-muted absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          <button
            type="button"
            onClick={onGenerate}
            className="w-9 h-9 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white flex items-center justify-center transition-all transform active:scale-90 shadow-md group"
            title="Generate PRD"
          >
            <svg className="w-4 h-4 transform group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 10l7-7m0 0l7 7m-7-7v18" />
            </svg>
          </button>
        </div>
      </div>
      <p className="text-xs text-brand-muted">
        Tekan <kbd className="px-1.5 py-0.5 rounded bg-brand-surface border border-brand-border font-mono text-[10px]">Ctrl + Enter</kbd> untuk langsung generate.
      </p>
    </section>
  );
}