"use client";

type HeaderProps = {
  currentStep: 1 | 2 | 3;
  historyOpen: boolean;
  historyLength: number;
  onGoToStep: (step: 1 | 2 | 3) => void;
  onToggleHistory: () => void;
};

export function Header({
  currentStep,
  historyOpen,
  historyLength,
  onGoToStep,
  onToggleHistory,
}: HeaderProps) {
  return (
    <header className="border-b border-brand-border bg-brand-bg/80 backdrop-blur sticky top-0 z-50 px-4 lg:px-8 py-3.5 grid grid-cols-[1fr_auto_1fr] items-center">
      <div className="flex items-center space-x-3">
        <button className="text-brand-muted hover:text-brand-text lg:hidden focus:outline-none" aria-label="Menu" type="button" onClick={onToggleHistory}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <button type="button" className="flex items-center space-x-2 cursor-pointer" onClick={() => onGoToStep(1)}>
          <div className="w-7 h-7 rounded-lg bg-brand-primary flex items-center justify-center font-bold text-white text-sm">P</div>
          <span className="font-bold text-lg tracking-tight text-brand-text">
            prd<span className="text-brand-primary">studio</span>
          </span>
        </button>
      </div>

      <nav className="flex items-center justify-center space-x-6 text-sm font-medium">
        <button type="button" className="flex items-center space-x-2 text-brand-primary cursor-pointer" onClick={() => onGoToStep(1)}>
          <span className="w-2 h-2 rounded-full bg-brand-primary" />
          <span>Struktur / Ide</span>
        </button>
        <div className="w-8 h-px bg-brand-border" />
        <button
          type="button"
          className={`flex items-center space-x-2 cursor-pointer transition-colors ${
            currentStep === 2 ? "text-brand-primary" : "text-brand-muted hover:text-brand-text"
          }`}
          onClick={() => onGoToStep(2)}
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
          onClick={() => onGoToStep(3)}
        >
          <span className={`w-2 h-2 rounded-full ${currentStep >= 3 ? "bg-brand-primary" : "bg-brand-border"}`} />
          <span>Download</span>
        </button>
      </nav>

      <div className="flex items-center justify-end space-x-3">
        <button
          type="button"
          onClick={onToggleHistory}
          className="flex items-center space-x-1.5 text-xs md:text-sm text-brand-muted hover:text-brand-text bg-brand-bg hover:bg-brand-surface-hover border border-brand-border px-3 py-1.5 rounded-lg transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="hidden sm:inline">History</span>
          {historyLength > 0 && (
            <span className="bg-brand-primary text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {historyLength}
            </span>
          )}
        </button>
        <span className="text-xs px-2.5 py-1 rounded-full bg-brand-surface border border-brand-border text-brand-muted font-mono">Free</span>
      </div>
    </header>
  );
}