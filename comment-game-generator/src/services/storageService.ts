import type { GameDifficulty, GameIdea, VideoDuration } from "../types/gameIdea";
import { parseStoredIdea } from "../schemas/gameIdeaSchema";

export type AspectMode = "16:9" | "9:16";

export interface HistoryEntry {
  idea: GameIdea;
  favorite: boolean;
}

export interface AppSettings {
  difficulty: GameDifficulty;
  duration: VideoDuration;
  aspect: AspectMode;
}

const HISTORY_KEY = "cgg.history.v1";
const SETTINGS_KEY = "cgg.settings.v1";
const HISTORY_LIMIT = 50;

export const DEFAULT_SETTINGS: AppSettings = {
  difficulty: "normal",
  duration: "long",
  aspect: "16:9",
};

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const entries: HistoryEntry[] = [];
    for (const e of list) {
      const idea = parseStoredIdea(e?.idea);
      if (idea) entries.push({ idea, favorite: Boolean(e?.favorite) });
    }
    return entries;
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(entries.slice(0, HISTORY_LIMIT))
    );
  } catch {
    // localStorageが使えない環境でも落とさない
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const s = JSON.parse(raw);
    return {
      difficulty: ["easy", "normal", "chaos"].includes(s?.difficulty)
        ? s.difficulty
        : DEFAULT_SETTINGS.difficulty,
      duration: ["shorts", "long"].includes(s?.duration)
        ? s.duration
        : DEFAULT_SETTINGS.duration,
      aspect: ["16:9", "9:16"].includes(s?.aspect)
        ? s.aspect
        : DEFAULT_SETTINGS.aspect,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
