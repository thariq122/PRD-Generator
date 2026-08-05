"use client";

type PRDPreviewProps = {
  viewMode: "preview" | "raw";
  onViewModeChange: (mode: "preview" | "raw") => void;
  renderedMarkdown: string;
  currentMarkdown: string;
  onCopy: () => void;
  onDownload: () => void;
  onExportPDF: () => void;
  onGoToStep1: () => void;
};

export function PRDPreview({
  viewMode,
  onViewModeChange,
  renderedMarkdown,
  currentMarkdown,
  onCopy,
  onDownload,
  onExportPDF,
  onGoToStep1,
}: PRDPreviewProps) {
  return (
    <section className="w-full max-w-5xl mx-auto space-y-4">
      <div className="bg-brand-surface border border-brand-border rounded-xl p-3 md:p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={onGoToStep1}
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
              onClick={() => onViewModeChange("preview")}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                viewMode === "preview" ? "bg-brand-surface text-brand-text" : "text-brand-muted hover:text-brand-text"
              }`}
            >
              Rendered
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("raw")}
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
            onClick={onCopy}
            className="flex items-center space-x-1.5 text-xs md:text-sm bg-brand-bg hover:bg-brand-surface-hover text-brand-text border border-brand-border px-3.5 py-1.5 rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
            </svg>
            <span>Copy</span>
          </button>
          <button
            type="button"
            onClick={onDownload}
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
              onClick={onExportPDF}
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
          <div
            className="prose max-w-none text-brand-text"
            dangerouslySetInnerHTML={{ __html: renderedMarkdown }}
          />
        ) : (
          <textarea
            value={currentMarkdown}
            readOnly
            className="w-full h-[550px] bg-brand-bg border border-brand-border rounded-xl p-4 font-mono text-sm text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-primary"
          />
        )}
      </div>
    </section>
  );
}