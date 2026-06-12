import type { GameDifficulty } from "../../types/gameIdea";

export interface DifficultyTuning {
  label: string;
  enemySpeedMul: number;
  enemyCountMul: number;
  timeMul: number;
  /** ボスの弾数倍率 */
  bulletMul: number;
  /** 攻撃予兆時間の倍率（小さいほど予兆が短く難しい） */
  telegraphMul: number;
  bossHpMul: number;
  playerHpBonus: number;
  chaosLevel: number;
}

const TUNINGS: Record<GameDifficulty, DifficultyTuning> = {
  easy: {
    label: "イージー",
    enemySpeedMul: 0.8,
    enemyCountMul: 0.7,
    timeMul: 1.2,
    bulletMul: 0.7,
    telegraphMul: 1.35,
    bossHpMul: 0.8,
    playerHpBonus: 1,
    chaosLevel: 0,
  },
  normal: {
    label: "ノーマル",
    enemySpeedMul: 1,
    enemyCountMul: 1,
    timeMul: 1,
    bulletMul: 1,
    telegraphMul: 1,
    bossHpMul: 1,
    playerHpBonus: 0,
    chaosLevel: 1,
  },
  chaos: {
    label: "カオス",
    enemySpeedMul: 1.3,
    enemyCountMul: 1.7,
    timeMul: 0.95,
    bulletMul: 1.8,
    telegraphMul: 0.65,
    bossHpMul: 1.2,
    playerHpBonus: 0,
    chaosLevel: 3,
  },
};

export function getDifficultyTuning(d: GameDifficulty): DifficultyTuning {
  return TUNINGS[d] ?? TUNINGS.normal;
}
