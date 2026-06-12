import { create } from "zustand";

export type MessageTone = "info" | "warn" | "big";

export interface HudMessage {
  text: string;
  tone: MessageTone;
}

interface GameHudState {
  score: number;
  itemsCollected: number;
  itemsTotal: number;
  timeLeft: number;
  hp: number;
  maxHp: number;
  bossHp: number | null;
  bossMaxHp: number | null;
  phase2: boolean;
  message: HudMessage | null;
  controlsHint: string;

  patch: (p: Partial<Omit<GameHudState, "patch" | "showMessage" | "resetHud">>) => void;
  showMessage: (text: string, tone?: MessageTone, ms?: number) => void;
  resetHud: (init: {
    timeLeft: number;
    hp: number;
    maxHp: number;
    itemsTotal?: number;
    bossHp?: number | null;
    bossMaxHp?: number | null;
    controlsHint?: string;
  }) => void;
}

let messageTimer: ReturnType<typeof setTimeout> | null = null;

export const useGameHudStore = create<GameHudState>((set) => ({
  score: 0,
  itemsCollected: 0,
  itemsTotal: 0,
  timeLeft: 0,
  hp: 0,
  maxHp: 0,
  bossHp: null,
  bossMaxHp: null,
  phase2: false,
  message: null,
  controlsHint: "",

  patch: (p) => set(p),

  showMessage: (text, tone = "info", ms = 1600) => {
    if (messageTimer) clearTimeout(messageTimer);
    set({ message: { text, tone } });
    messageTimer = setTimeout(() => {
      set({ message: null });
      messageTimer = null;
    }, ms);
  },

  resetHud: (init) => {
    if (messageTimer) {
      clearTimeout(messageTimer);
      messageTimer = null;
    }
    set({
      score: 0,
      itemsCollected: 0,
      itemsTotal: init.itemsTotal ?? 0,
      timeLeft: init.timeLeft,
      hp: init.hp,
      maxHp: init.maxHp,
      bossHp: init.bossHp ?? null,
      bossMaxHp: init.bossMaxHp ?? null,
      phase2: false,
      message: null,
      controlsHint: init.controlsHint ?? "",
    });
  },
}));
