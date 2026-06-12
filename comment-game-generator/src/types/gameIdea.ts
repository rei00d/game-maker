import type { GameVisuals } from "./visualSpec";

export type GameTemplateId = "collect-and-run" | "boss-dodge";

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
   * コメント内容から生成された見た目定義。
   * 古い保存データには存在しないためoptional。
   * 利用側は resolveVisuals() で必ず補完して使う。
   */
  visuals?: GameVisuals;

  generatedBy: GeneratedBy;
  createdAt: string;
}
