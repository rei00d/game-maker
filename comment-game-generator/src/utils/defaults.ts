import type {
  GameDifficulty,
  GameIdea,
  GameParams,
  GameTemplateId,
  VideoDuration,
} from "../types/gameIdea";

export const TEMPLATE_DEFAULT_PARAMS: Record<GameTemplateId, GameParams> = {
  "collect-and-run": {
    timeLimit: 60,
    itemCount: 8,
    enemyCount: 2,
    enemySpeed: 3.2,
    playerSpeed: 5.4,
    playerHp: 3,
    obstacleCount: 8,
    chaosLevel: 0,
  },
  "boss-dodge": {
    timeLimit: 120,
    itemCount: 0,
    enemyCount: 1,
    enemySpeed: 3.5,
    playerSpeed: 5.6,
    playerHp: 5,
    bossHp: 20,
    obstacleCount: 0,
    chaosLevel: 0,
  },
};

export function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

/**
 * 壊れたGameIdeaが来てもゲームが落ちないよう、
 * テンプレートごとのdefault値で補正して安全な数値だけを返す。
 */
export function sanitizeParams(idea: GameIdea): Required<GameParams> {
  const template: GameTemplateId =
    idea.template === "boss-dodge" ? "boss-dodge" : "collect-and-run";
  const d = TEMPLATE_DEFAULT_PARAMS[template];
  const p = idea.gameParams ?? d;
  return {
    timeLimit: clamp(p.timeLimit ?? d.timeLimit, 10, 600),
    itemCount: Math.round(clamp(p.itemCount ?? d.itemCount, 0, 40)),
    enemyCount: Math.round(clamp(p.enemyCount ?? d.enemyCount, 0, 12)),
    enemySpeed: clamp(p.enemySpeed ?? d.enemySpeed, 0.5, 12),
    playerSpeed: clamp(p.playerSpeed ?? d.playerSpeed, 1, 14),
    playerHp: Math.round(clamp(p.playerHp ?? d.playerHp, 1, 20)),
    bossHp: Math.round(clamp(p.bossHp ?? d.bossHp ?? 20, 1, 200)),
    obstacleCount: Math.round(clamp(p.obstacleCount ?? d.obstacleCount ?? 0, 0, 30)),
    chaosLevel: clamp(p.chaosLevel ?? d.chaosLevel ?? 0, 0, 10),
  };
}

const WIN_COMMENTS = [
  "なぜ勝てた？",
  "思ったよりちゃんとゲームです",
  "コメント主、感謝してください",
  "これは奇跡の収録回",
];

const LOSE_COMMENTS = [
  "もう無理です",
  "これコメント主のせいです",
  "最後で地獄になった",
  "次回リベンジ確定です",
];

export function pickResultComment(idea: GameIdea, outcome: "win" | "lose"): string {
  const pool = outcome === "win" ? WIN_COMMENTS : LOSE_COMMENTS;
  const seed = (idea.title?.length ?? 0) + (outcome === "win" ? 1 : 0) + Date.now();
  return pool[Math.abs(seed) % pool.length];
}

export function buildEmptyIdeaBase(
  comment: string,
  difficulty: GameDifficulty,
  duration: VideoDuration
): Pick<GameIdea, "sourceComment" | "difficulty" | "duration"> {
  return { sourceComment: comment, difficulty, duration };
}
