export type HistoryItem = {
  id: string;
  idea: string;
  language: "id" | "en";
  markdown: string;
  model: string;
  createdAt: string;
};

const STORAGE_KEY = "prd-studio-history";
const MAX_ITEMS = 50;

export function loadHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isHistoryItem);
  } catch {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // storage full or unavailable, ignore
  }
}

export function createHistoryItem(input: {
  idea: string;
  language: "id" | "en";
  markdown: string;
  model?: string;
}): HistoryItem {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    idea: input.idea,
    language: input.language,
    markdown: input.markdown,
    model: input.model ?? "",
    createdAt: new Date().toISOString(),
  };
}

function isHistoryItem(value: unknown): value is HistoryItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.idea === "string" &&
    (item.language === "id" || item.language === "en") &&
    typeof item.markdown === "string" &&
    typeof item.model === "string" &&
    typeof item.createdAt === "string"
  );
}
