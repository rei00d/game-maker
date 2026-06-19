import { create } from "zustand";
import type { GameDifficulty, GameIdea, VideoDuration } from "../types/gameIdea";
import type { AspectMode, HistoryEntry } from "../services/storageService";
import {
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
} from "../services/storageService";
import { generateGameIdea } from "../services/generateGameIdea";
import { getConfiguredProviderName } from "../providers/providerFactory";
import {
  enrichIdeaWithGeneratedModel,
  isModelGenAvailable,
} from "../services/modelGenService";

export type ModelGenStatus = "idle" | "generating" | "done" | "failed";

interface AppState {
  comment: string;
  difficulty: GameDifficulty;
  duration: VideoDuration;
  aspect: AspectMode;

  currentIdea: GameIdea | null;
  history: HistoryEntry[];
  generating: boolean;

  configuredProvider: string;
  lastProviderUsed: string | null;
  lastFallbackUsed: boolean;
  /** AI 3Dモデル生成(β)の状態。MESHY_API_KEYが無ければ常にidle */
  modelGenStatus: ModelGenStatus;

  setComment: (c: string) => void;
  setDifficulty: (d: GameDifficulty) => void;
  setDuration: (d: VideoDuration) => void;
  setAspect: (a: AspectMode) => void;

  generate: () => Promise<void>;
  loadIdea: (idea: GameIdea) => void;
  deleteFromHistory: (id: string) => void;
  toggleFavorite: (id: string) => void;
}

const initialSettings = loadSettings();

export const useAppStore = create<AppState>((set, get) => ({
  comment: "",
  difficulty: initialSettings.difficulty,
  duration: initialSettings.duration,
  aspect: initialSettings.aspect,

  currentIdea: null,
  history: loadHistory(),
  generating: false,

  configuredProvider: getConfiguredProviderName(),
  lastProviderUsed: null,
  lastFallbackUsed: false,
  modelGenStatus: "idle",

  setComment: (c) => set({ comment: c }),

  setDifficulty: (d) => {
    set({ difficulty: d });
    const { duration, aspect } = get();
    saveSettings({ difficulty: d, duration, aspect });
  },

  setDuration: (d) => {
    set({ duration: d });
    const { difficulty, aspect } = get();
    saveSettings({ difficulty, duration: d, aspect });
  },

  setAspect: (a) => {
    set({ aspect: a });
    const { difficulty, duration } = get();
    saveSettings({ difficulty, duration, aspect: a });
  },

  generate: async () => {
    const { comment, difficulty, duration, generating } = get();
    if (generating) return;
    set({ generating: true });
    try {
      const outcome = await generateGameIdea({ comment, difficulty, duration });
      const entry: HistoryEntry = { idea: outcome.idea, favorite: false };
      const history = [entry, ...get().history].slice(0, 50);
      saveHistory(history);
      set({
        currentIdea: outcome.idea,
        history,
        lastProviderUsed: outcome.providerName,
        lastFallbackUsed: outcome.fallbackUsed,
      });

      // AI 3Dモデル生成(β): キーがあれば裏で生成し、完了したら差し替える。
      // 数分かかることがあるが、企画表示やプレイはブロックしない。
      if (isModelGenAvailable()) {
        set({ modelGenStatus: "generating" });
        void enrichIdeaWithGeneratedModel(outcome.idea)
          .then((updated) => {
            if (!updated) {
              set({ modelGenStatus: "failed" });
              return;
            }
            const newHistory = get().history.map((e) =>
              e.idea.id === updated.id ? { ...e, idea: updated } : e
            );
            saveHistory(newHistory);
            set({
              history: newHistory,
              modelGenStatus: "done",
              currentIdea:
                get().currentIdea?.id === updated.id ? updated : get().currentIdea,
            });
          })
          .catch(() => set({ modelGenStatus: "failed" }));
      } else {
        set({ modelGenStatus: "idle" });
      }
    } finally {
      set({ generating: false });
    }
  },

  loadIdea: (idea) => set({ currentIdea: idea }),

  deleteFromHistory: (id) => {
    const history = get().history.filter((e) => e.idea.id !== id);
    saveHistory(history);
    set({ history });
  },

  toggleFavorite: (id) => {
    const history = get().history.map((e) =>
      e.idea.id === id ? { ...e, favorite: !e.favorite } : e
    );
    saveHistory(history);
    set({ history });
  },
}));
