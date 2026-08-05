"use client";

import { useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";
import { createHistoryItem, HistoryItem, loadHistory, saveHistory } from "@/lib/history";
import { renderMarkdown, slugifyIdea } from "@/lib/markdown";
import { loadingSteps, sampleIdea } from "@/lib/constants";
import { Step, ViewMode, LoadingStep } from "@/types";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { HistorySidebar } from "@/components/layout/history-sidebar";
import { IdeaForm } from "@/components/features/idea-form";
import { LoadingState } from "@/components/features/loading-state";
import { PRDPreview } from "@/components/features/prd-preview";

export default function Home() {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const pdfRootRef = useRef<HTMLDivElement | null>(null);
  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const loadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [idea, setIdea] = useState("");
  const [language, setLanguage] = useState<"id" | "en">("id");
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

  const renderedMarkdown = renderMarkdown(currentMarkdown);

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
      <Header
        currentStep={currentStep}
        historyOpen={historyOpen}
        historyLength={history.length}
        onGoToStep={goToStep}
        onToggleHistory={() => setHistoryOpen(true)}
      />

      <main className="flex-grow flex items-center justify-center p-4 md:p-6 my-auto">
        {currentStep === 1 && !isLoading && (
          <IdeaForm
            idea={idea}
            language={language}
            onIdeaChange={setIdea}
            onLanguageChange={setLanguage}
            onGenerate={generatePRD}
            onFillSample={fillSamplePrompt}
          />
        )}

        {isLoading && (
          <LoadingState progress={loadingProgress} status={loadingStatus} />
        )}

        {currentStep >= 2 && !isLoading && (
          <PRDPreview
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            renderedMarkdown={renderedMarkdown}
            currentMarkdown={currentMarkdown}
            onCopy={copyMarkdown}
            onDownload={downloadMarkdown}
            onExportPDF={exportPDF}
            onGoToStep1={() => goToStep(1)}
          />
        )}
      </main>

      <div
        ref={pdfRootRef}
        aria-hidden
        className="absolute left-[-10000px] top-0 prose-print p-8 bg-white"
        style={{ display: "none", width: "703px" }}
        dangerouslySetInnerHTML={{ __html: renderedMarkdown }}
      />

      <Footer />

      <HistorySidebar
        history={history}
        historyOpen={historyOpen}
        activeHistoryId={activeHistoryId}
        onClose={() => setHistoryOpen(false)}
        onOpenItem={openHistoryItem}
        onDeleteItem={deleteHistoryItem}
        onClearHistory={clearHistory}
        formatDate={formatDate}
        onShowToast={showToast}
      />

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