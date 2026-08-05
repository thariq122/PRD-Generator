"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { createHistoryItem, HistoryItem, loadHistory, saveHistory } from "@/lib/history";
import { text } from "stream/consumers";

type Language = "id" | "en";
type Step = 1 | 2 | 3;
type ViewMode = "preview" | "raw";

type LoadingStep = {
  progress: string;
  text: string;
};

const loadingSteps: LoadingStep[] = [
  { progress: "25%", text: "Menganalisis ide produk & konteks..." },
  { progress: "55%", text: "Menyusun User Stories & MVP features..." },
  { progress: "85%", text: "Merancang Tech Stack & Data Schema..." },
  { progress: "100%", text: "Membuat dokumen Markdown PRD..." },
];

const sampleIdea =
  "Aplikasi tracking pengeluaran harian, bisa input lewat WhatsApp, ada dashboard ringkasan bulanan, dan sistem pengingat budget otomatis.";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function Typewriter({ 
  words, 
  typingSpeed = 80, 
  deletingSpeed = 40, 
  pauseTime = 1500,
  className = "text-brand-text"
}: { 
  words: string[]; 
  typingSpeed?: number; 
  deletingSpeed?: number; 
  pauseTime?: number;
  className?: string;
}) {
  const [text, setText] = useState("");
  const [wordIndex, setWordIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const currentWord = words[wordIndex];
    let timeout: ReturnType<typeof setTimeout>;

    if (isPaused) {
      timeout = setTimeout(() => {
        setIsPaused(false);
        setIsDeleting(true);
      }, pauseTime);
    } else if (isDeleting) {
      if (text === "") {
        setIsDeleting(false);
        setWordIndex((prev) => (prev + 1) % words.length);
      } else {
        timeout = setTimeout(() => {
          setText(currentWord.substring(0, text.length - 1));
        }, deletingSpeed);
      }
    } else {
      if (text === currentWord) {
        timeout = setTimeout(() => setIsPaused(true), pauseTime);
      } else {
        timeout = setTimeout(() => {
          setText(currentWord.substring(0, text.length + 1));
        }, typingSpeed);
      }
    }

    return () => clearTimeout(timeout);
  }, [text, isDeleting, isPaused, wordIndex, words, typingSpeed, deletingSpeed, pauseTime]);

  return (
    <span className={`relative ${className}`}>
      {text}
      <span className="inline-block w-[2px] h-6 ml-1 bg-brand-primary align-middle animate-pulse" />
    </span>
  );
}

function renderMarkdown(markdown: string) {
  const escaped = escapeHtml(markdown);

  return escaped
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    .replace(/^> (.*$)/gim, "<blockquote>$1</blockquote>")
    .replace(/^- \[x\] (.*$)/gim, '<li><input type="checkbox" checked disabled /> $1</li>')
    .replace(/^- \[ \] (.*$)/gim, '<li><input type="checkbox" disabled /> $1</li>')
    .replace(/^- (.*$)/gim, "<li>$1</li>")
    .replace(/^\d+\. (.*$)/gim, "<li>$1</li>")
    .replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/gim, "<em>$1</em>")
    .replace(/`([^`]+)`/gim, "<code>$1</code>")
    .replace(/```text([\s\S]*?)```/gim, "<pre><code>$1</code></pre>")
    .replace(/\n---\n/gim, "<hr />")
    .replace(/(?:<li>.*?<\/li>\n?)+/gim, (match) => `<ul>${match}</ul>`)
    .split("\n\n")
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";
      if (/^<(h1|h2|h3|blockquote|pre|ul|hr)/.test(trimmed)) return trimmed;
      return `<p>${trimmed.replace(/\n/g, "<br />")}</p>`;
    })
    .join("");
}

function slugifyIdea(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
}

    
export default function Home() {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const pdfRootRef = useRef<HTMLDivElement | null>(null);
  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [idea, setIdea] = useState("");
  const [language, setLanguage] = useState<Language>("id");
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [viewMode, setViewMode] = useState<ViewMode>("preview");
  const [currentMarkdown, setCurrentMarkdown] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState("0%");
  const [loadingStatus, setLoadingStatus] = useState("Mengolah Ide Produk...");
  const [toastMessage, setToastMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);

  const renderedMarkdown = useMemo(() => renderMarkdown(currentMarkdown), [currentMarkdown]);

  const showToast = (message: string) => {
    setToastMessage(message);
    setToastVisible(true);

    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }

    toastTimeoutRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 3000);
  };

  const fillSamplePrompt = () => {
    setIdea(sampleIdea);
    textareaRef.current?.focus();
    showToast("Contoh ide berhasil dimuat!");
  };

  const goToStep = (step: Step) => {
    if (step !== 1 && !currentMarkdown) {
      showToast("Buat PRD terlebih dahulu!");
      return;
    }

    if (step === 3) {
      void downloadMarkdown();
    }

    setCurrentStep(step);
  };

  const generatePRD = async () => {
    const trimmedIdea = idea.trim();
    if (!trimmedIdea) {
      showToast("Silakan tuliskan ide produk Anda terlebih dahulu!");
      return;
    }

    setIsLoading(true);
    setCurrentStep(1);
    setLoadingProgress("0%");
    setLoadingStatus("Mengolah Ide Produk...");

    let index = 0;

    if (loadingIntervalRef.current) {
      clearInterval(loadingIntervalRef.current);
    }

    if (loadingTimeoutRef.current) {
      clearTimeout(loadingTimeoutRef.current);
    }

    loadingIntervalRef.current = setInterval(() => {
      if (index < loadingSteps.length) {
        setLoadingProgress(loadingSteps[index].progress);
        setLoadingStatus(loadingSteps[index].text);
        index += 1;
        return;
      }
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
      }
    }, 500);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: trimmedIdea, language }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.detail ?? data?.error ?? "Gagal generate PRD");
      }

      setCurrentMarkdown(data.markdown);
      setCurrentStep(2);
      setViewMode("preview");
      setActiveHistoryId(null);
      const item = createHistoryItem({
        idea: trimmedIdea,
        language,
        markdown: data.markdown,
        model: data?.model,
      });
      setHistory((prev) => {
        const next = [item, ...prev];
        saveHistory(next);
        return next;
      });
      showToast("PRD Berhasil Dibuat oleh AI!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan tidak diketahui";
      showToast(msg);
      setCurrentStep(1);
    } finally {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current);
      }
      setIsLoading(false);
    }
  };

  const copyMarkdown = async () => {
    if (!currentMarkdown) return;

    try {
      await navigator.clipboard.writeText(currentMarkdown);
      showToast("Markdown berhasil disalin ke clipboard!");
    } catch {
      showToast("Gagal menyalin markdown!");
    }
  };

  const downloadMarkdown = async () => {
    if (!currentMarkdown) return;

    const fileName = slugifyIdea(idea) || "PRD_Studio_Output";
    const blob = new Blob([currentMarkdown], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${fileName}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`File ${fileName}.md berhasil diunduh!`);
  };

  const exportPDF = async () => {
    if (!currentMarkdown) return;
    const root = pdfRootRef.current;
    if (!root) return;

    showToast("Menyiapkan file PDF...");
    root.style.display = "block";

    try {
      const canvas = await html2canvas(root, { backgroundColor: "#ffffff", scale: 2, useCORS: true });
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 12;
      const imgWidth = pageWidth - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      const pageContentHeight = pageHeight - margin * 2;

      let heightLeft = imgHeight;
      let position = margin;

      pdf.addImage(imgData, "JPEG", margin, position, imgWidth, imgHeight);
      heightLeft -= pageContentHeight;

      while (heightLeft > 0) {
        position -= pageContentHeight;
        pdf.addPage();
        pdf.addImage(imgData, "JPEG", margin, position, imgWidth, imgHeight);
        heightLeft -= pageContentHeight;
      }

      const fileName = slugifyIdea(idea) || "PRD_Studio_Output";
      pdf.save(`${fileName}.pdf`);
      showToast("File PDF berhasil diunduh!");
    } catch {
      showToast("Gagal membuat file PDF!");
    } finally {
      root.style.display = "none";
    }
  };

  useEffect(() => {
    const intervalRef = loadingIntervalRef;
    const timeoutRef = loadingTimeoutRef;
    const toastRef = toastTimeoutRef;

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (toastRef.current) {
        clearTimeout(toastRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setHistory(loadHistory());
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const openHistoryItem = (item: HistoryItem) => {
    setActiveHistoryId(item.id);
    setIdea(item.idea);
    setLanguage(item.language);
    setCurrentMarkdown(item.markdown);
    setCurrentStep(2);
    setViewMode("preview");
    setHistoryOpen(false);
    showToast("History PRD berhasil dibuka!");
  };

  const deleteHistoryItem = (id: string) => {
    const next = history.filter((item) => item.id !== id);
    setHistory(next);
    saveHistory(next);
    if (activeHistoryId === id) {
      setActiveHistoryId(null);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    saveHistory([]);
    setActiveHistoryId(null);
    showToast("History berhasil dihapus!");
  };

  const formatDate = (iso: string) => {
    const date = new Date(iso);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <header className="border-b border-brand-border bg-brand-bg/80 backdrop-blur sticky top-0 z-50 px-4 lg:px-8 py-3.5 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex items-center space-x-3">
          <button className="text-brand-muted hover:text-brand-text lg:hidden focus:outline-none" aria-label="Menu" type="button" onClick={() => setHistoryOpen(true)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <button type="button" className="flex items-center space-x-2 cursor-pointer" onClick={() => goToStep(1)}>
            <div className="w-7 h-7 rounded-lg bg-brand-primary flex items-center justify-center font-bold text-white text-sm">P</div>
            <span className="font-bold text-lg tracking-tight text-brand-text">
              prd<span className="text-brand-primary">studio</span>
            </span>
          </button>
        </div>

        <nav className="flex items-center justify-center space-x-6 text-sm font-medium">
          <button type="button" className="flex items-center space-x-2 text-brand-primary cursor-pointer" onClick={() => goToStep(1)}>
            <span className="w-2 h-2 rounded-full bg-brand-primary" />
            <span>Struktur / Ide</span>
          </button>
          <div className="w-8 h-px bg-brand-border" />
          <button
            type="button"
            className={`flex items-center space-x-2 cursor-pointer transition-colors ${
              currentStep === 2 ? "text-brand-primary" : "text-brand-muted hover:text-brand-text"
            }`}
            onClick={() => goToStep(2)}
          >
            <span className={`w-2 h-2 rounded-full ${currentStep >= 2 ? "bg-brand-primary" : "bg-brand-border"}`} />
            <span>PRD Preview</span>
          </button>
          <div className="w-8 h-px bg-brand-border" />
          <button
            type="button"
            className={`flex items-center space-x-2 cursor-pointer transition-colors ${
              currentStep === 3 ? "text-brand-primary" : "text-brand-muted hover:text-brand-text"
            }`}
            onClick={() => goToStep(3)}
          >
            <span className={`w-2 h-2 rounded-full ${currentStep >= 3 ? "bg-brand-primary" : "bg-brand-border"}`} />
            <span>Download</span>
          </button>
        </nav>

        <div className="flex items-center justify-end space-x-3">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="flex items-center space-x-1.5 text-xs md:text-sm text-brand-muted hover:text-brand-text bg-brand-bg hover:bg-brand-surface-hover border border-brand-border px-3 py-1.5 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="hidden sm:inline">History</span>
            {history.length > 0 && (
              <span className="bg-brand-primary text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {history.length}
              </span>
            )}
          </button>
          <span className="text-xs px-2.5 py-1 rounded-full bg-brand-surface border border-brand-border text-brand-muted font-mono">Free</span>
        </div>
      </header>

      <main className="flex-grow flex items-center justify-center p-4 md:p-6 my-auto">
        {currentStep === 1 && !isLoading && (
          <section className="w-full max-w-2xl mx-auto flex flex-col items-center space-y-6 transition-all duration-300">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center space-x-2">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-brand-text">
                  Mau bikin <Typewriter words={["Aplikasi", "Website", "Tools AI"]}
                  className = "text-red-400"/>?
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
                  onClick={fillSamplePrompt}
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
                onChange={(event) => setIdea(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                    event.preventDefault();
                    generatePRD();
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
                      onChange={(event) => setLanguage(event.target.value as Language)}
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
                  onClick={generatePRD}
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
        )}

        {isLoading && (
          <section className="w-full max-w-md mx-auto text-center space-y-6 py-12">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-brand-surface" />
              <div className="absolute inset-0 rounded-full border-4 border-brand-primary border-t-transparent animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center font-bold text-brand-primary text-xs">GEMINI</div>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-brand-text">{loadingStatus}</h3>
              <p className="text-sm text-brand-muted animate-pulse">Menyusun struktur PRD, User Stories & Tech Stack...</p>
            </div>
            <div className="w-full bg-brand-surface h-1.5 rounded-full overflow-hidden border border-brand-border">
              <div className="bg-brand-primary h-full transition-all duration-300" style={{ width: loadingProgress }} />
            </div>
          </section>
        )}

        {currentStep >= 2 && !isLoading && (
          <section className="w-full max-w-5xl mx-auto space-y-4">
            <div className="bg-brand-surface border border-brand-border rounded-xl p-3 md:p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="flex items-center space-x-1.5 text-xs md:text-sm text-brand-muted hover:text-brand-text bg-brand-bg px-3 py-1.5 rounded-lg border border-brand-border transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  <span>Edit Ide</span>
                </button>
                <span className="text-brand-border">|</span>
                <div className="flex items-center space-x-1 bg-brand-bg p-1 rounded-lg border border-brand-border text-xs">
                  <button
                    type="button"
                    onClick={() => setViewMode("preview")}
                    className={`px-3 py-1 rounded-md font-medium transition-colors ${
                      viewMode === "preview" ? "bg-brand-surface text-brand-text" : "text-brand-muted hover:text-brand-text"
                    }`}
                  >
                    Rendered
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("raw")}
                    className={`px-3 py-1 rounded-md font-medium transition-colors ${
                      viewMode === "raw" ? "bg-brand-surface text-brand-text" : "text-brand-muted hover:text-brand-text"
                    }`}
                  >
                    Raw Markdown
                  </button>
                </div>
              </div>

               <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => void copyMarkdown()}
                  className="flex items-center space-x-1.5 text-xs md:text-sm bg-brand-bg hover:bg-brand-surface-hover text-brand-text border border-brand-border px-3.5 py-1.5 rounded-lg transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                  </svg>
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => void downloadMarkdown()}
                  className="flex items-center space-x-1.5 text-xs md:text-sm bg-brand-primary hover:bg-brand-primary-hover text-white font-medium px-4 py-1.5 rounded-lg transition-all shadow-md active:scale-95"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>Download .md</span>
                </button>
                {viewMode === "preview" && (
                  <button
                    type="button"
                    onClick={() => void exportPDF()}
                    className="flex items-center space-x-1.5 text-xs md:text-sm bg-brand-bg hover:bg-brand-surface-hover text-brand-text border border-brand-border px-3.5 py-1.5 rounded-lg transition-colors"
                    title="Export to PDF"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 9V2h12v7m-9 5h.01M15 14h.01M9 18h6v2H9z" />
                    </svg>
                    <span>Export PDF</span>
                  </button>
                )}
              </div>
            </div>

            <div className="bg-brand-surface border border-brand-border rounded-2xl p-6 md:p-8 shadow-2xl min-h-[500px] overflow-x-auto">
              {viewMode === "preview" ? (
                <div ref={previewRef} className="prose max-w-none text-brand-text" dangerouslySetInnerHTML={{ __html: renderedMarkdown }} />
              ) : (
                <textarea
                  value={currentMarkdown}
                  readOnly
                  className="w-full h-[550px] bg-brand-bg border border-brand-border rounded-xl p-4 font-mono text-sm text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-primary"
                />
              )}
            </div>
          </section>
        )}
      </main>

      <div
        ref={pdfRootRef}
        aria-hidden
        className="absolute left-[-10000px] top-0 prose-print p-8 bg-white"
        style={{ display: "none", width: "703px" }}
        dangerouslySetInnerHTML={{ __html: renderedMarkdown }}
      />

      <footer className="border-t border-brand-border/40 py-4 px-4 text-center text-xs text-brand-muted">
        <div className="flex items-center justify-center space-x-4">
          <span>
            Build By <strong className="text-brand-text font-medium">Thariq</strong>
          </span>
          <span className="text-brand-border">•</span>
          <a href="https://github.com/thariq122" target="_blank" rel="noreferrer" className="hover:text-brand-text transition-colors inline-flex items-center space-x-1">
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
            <span>GitHub</span>
          </a>
        </div>
      </footer>

      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity ${
          historyOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setHistoryOpen(false)}
      />

      <aside
        className={`fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-brand-surface border-r border-brand-border z-50 flex flex-col shadow-2xl transition-transform duration-300 ${
          historyOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-brand-border">
          <div className="flex items-center space-x-2">
            <svg className="w-5 h-5 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="font-semibold text-brand-text">Riwayat PRD</h2>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-brand-bg border border-brand-border text-brand-muted">
              {history.length}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="text-xs text-brand-muted hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-brand-bg"
              >
                Bersihkan
              </button>
            )}
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="text-brand-muted hover:text-brand-text transition-colors"
              aria-label="Tutup history"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-3 text-brand-muted">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm">Belum ada riwayat.<br />Generate PRD pertama kamu!</p>
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className={`group rounded-xl border p-3 cursor-pointer transition-colors ${
                  activeHistoryId === item.id
                    ? "border-brand-primary bg-brand-primary/10"
                    : "border-brand-border bg-brand-bg hover:border-brand-primary/60 hover:bg-brand-surface-hover"
                }`}
                onClick={() => openHistoryItem(item)}
              >
                <p className="text-sm font-medium text-brand-text line-clamp-2">{item.idea}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[10px] font-mono text-brand-muted">{formatDate(item.createdAt)}</span>
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void (async () => {
                          try {
                            await navigator.clipboard.writeText(item.markdown);
                            showToast("Markdown history disalin!");
                          } catch {
                            showToast("Gagal menyalin markdown!");
                          }
                        })();
                      }}
                      className="p-1.5 text-brand-muted hover:text-brand-text rounded transition-colors"
                      aria-label="Salin markdown"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        deleteHistoryItem(item.id);
                      }}
                      className="p-1.5 text-brand-muted hover:text-red-400 rounded transition-colors"
                      aria-label="Hapus history"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      <div
        className={`fixed bottom-6 right-6 bg-brand-surface border border-brand-primary text-brand-text px-4 py-3 rounded-xl shadow-2xl flex items-center space-x-3 transition-all duration-300 z-50 ${
          toastVisible ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0"
        }`}
      >
        <div className="w-2 h-2 rounded-full bg-brand-primary animate-ping" />
        <span className="text-sm font-medium">{toastMessage}</span>
      </div>
    </>
  );
}
