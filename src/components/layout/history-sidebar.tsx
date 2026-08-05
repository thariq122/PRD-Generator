"use client";

import { HistoryItem } from "@/lib/history";

type HistorySidebarProps = {
  history: HistoryItem[];
  historyOpen: boolean;
  activeHistoryId: string | null;
  onClose: () => void;
  onOpenItem: (item: HistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearHistory: () => void;
  formatDate: (iso: string) => string;
  onShowToast: (message: string) => void;
};

export function HistorySidebar({
  history,
  historyOpen,
  activeHistoryId,
  onClose,
  onOpenItem,
  onDeleteItem,
  onClearHistory,
  formatDate,
  onShowToast,
}: HistorySidebarProps) {
  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity ${
          historyOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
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
                onClick={onClearHistory}
                className="text-xs text-brand-muted hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-brand-bg"
              >
                Bersihkan
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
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
                onClick={() => onOpenItem(item)}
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
                            onShowToast("Markdown history disalin!");
                          } catch {
                            onShowToast("Gagal menyalin markdown!");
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
                        onDeleteItem(item.id);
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
    </>
  );
}