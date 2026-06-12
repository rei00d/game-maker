import type { GameIdea } from "../types/gameIdea";
import { localRuleProvider } from "../providers/LocalRuleProvider";

export interface SampleSeed {
  comment: string;
  label: string;
}

/** collect-and-run 5個 + boss-dodge 5個 = 計10個のサンプル */
export const SAMPLE_SEEDS: SampleSeed[] = [
  // collect-and-run
  { comment: "カニから逃げながらラーメンを集めるゲーム", label: "カニ×ラーメン" },
  { comment: "巨大な掃除機から逃げながら靴下を集めるゲーム", label: "掃除機×靴下" },
  { comment: "怒った店長から逃げながらレシートを集めるゲーム", label: "店長×レシート" },
  { comment: "走る冷蔵庫から逃げながら卵を集めるゲーム", label: "冷蔵庫×卵" },
  { comment: "謎の鳥から逃げながらポテトを集めるゲーム", label: "鳥×ポテト" },
  // boss-dodge
  { comment: "巨大プリンと戦うゲーム", label: "VS 巨大プリン" },
  { comment: "怒った自販機を倒すゲーム", label: "VS 自販機" },
  { comment: "歩く冷蔵庫と戦うゲーム", label: "VS 冷蔵庫" },
  { comment: "巨大たこ焼きを倒すゲーム", label: "VS たこ焼き" },
  { comment: "暴走する目覚まし時計と戦うゲーム", label: "VS 目覚まし時計" },
];

/** Generateを通さず、サンプルコメントから完成済みGameIdeaを作る */
export function buildSampleIdeas(): GameIdea[] {
  return SAMPLE_SEEDS.map((seed) =>
    localRuleProvider.generateSync({
      comment: seed.comment,
      difficulty: "normal",
      duration: "long",
    })
  );
}
