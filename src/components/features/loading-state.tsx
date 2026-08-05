type LoadingStateProps = {
  progress: string;
  status: string;
};

export function LoadingState({ progress, status }: LoadingStateProps) {
  return (
    <section className="w-full max-w-md mx-auto text-center space-y-6 py-12">
      <div className="relative w-20 h-20 mx-auto">
        <div className="absolute inset-0 rounded-full border-4 border-brand-surface" />
        <div className="absolute inset-0 rounded-full border-4 border-brand-primary border-t-transparent animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center font-bold text-brand-primary text-xs">GEMINI</div>
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-brand-text">{status}</h3>
        <p className="text-sm text-brand-muted animate-pulse">Menyusun struktur PRD, User Stories & Tech Stack...</p>
      </div>
      <div className="w-full bg-brand-surface h-1.5 rounded-full overflow-hidden border border-brand-border">
        <div className="bg-brand-primary h-full transition-all duration-300" style={{ width: progress }} />
      </div>
    </section>
  );
}