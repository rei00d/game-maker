import type { GameVisuals } from "./visualSpec";

export type GameTemplateId = "collect-and-run" | "boss-dodge";

/**
 * コメントから抽出される「ルール改変」ID。
 * テンプレート（遊びの骨格）はそのままに、コメントごとに手触りを変える。
 * 新IDを足したら MODIFIER_CATALOG（utils/modifiers.ts）にも定義を追加すること。
 */
export const MODIFIER_IDS = [
  "darkness",
  "slippery",
  "double-time",
  "swarm",
  "fleeing-items",
] as const;

export type GameModifierId = (typeof MODIFIER_IDS)[number];

/** モディファイアのカタログ項目（表示・適用判定に使う） */
export interface GameModifier {
  id: GameModifierId;
  label: string;
  emoji: string;
  description: string;
  /** この修飾が効くテンプレート */
  templates: GameTemplateId[];
}

export type GameDifficulty = "easy" | "normal" | "chaos";

export type VideoDuration = "shorts" | "long";

export type GeneratedBy =
  | "local"
  | "mock"
  | "openai"
  | "claude"
  | "gemini"
  | "openrouter";

export interface GameParams {
  timeLimit: number;
  itemCount: number;
  enemyCount: number;
  enemySpeed: number;
  playerSpeed: number;
  playerHp: number;
  bossHp?: number;
  obstacleCount?: number;
  chaosLevel?: number;
}

export interface GameIdea {
  id: string;
  sourceComment: string;

  title: string;
  template: GameTemplateId;
  genre: string;
  concept: string;

  playerGoal: string;
  enemy: string;
  item: string;

  winCondition: string;
  loseCondition: string;
  specialRule: string;

  difficulty: GameDifficulty;
  duration: VideoDuration;

  videoHook: string;
  highlightMoment: string;

  youtubeTitles: string[];
  thumbnailTexts: string[];
  introScript: string;
  reactionLines: string[];
  winLine: string;
  loseLine: string;
  outroScript: string;
  nextEpisodePrompt: string;

  gameParams: GameParams;

  /**
   * コメントから抽出された特殊ルール（モディファイア）のID一覧。
   * テンプレートはこれを読んで暗闇・氷床・倍速などの挙動を切り替える。
   * 古い保存データには存在しないためoptional（利用側は `?? []` で扱う）。
   */
  modifiers?: GameModifierId[];

  /**
   * コメント内容から生成された見た目定義。
   * 古い保存データには存在しないためoptional。
   * 利用側は resolveVisuals() で必ず補完して使う。
   */
  visuals?: GameVisuals;

  generatedBy: GeneratedBy;
  createdAt: string;
}
