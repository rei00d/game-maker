import { z } from "zod";
import type { GameIdea } from "../types/gameIdea";
import { MODIFIER_IDS } from "../types/gameIdea";
import type { VisualSpec } from "../types/visualSpec";
import { applyModelRegistry } from "../utils/modelRegistry";

export const GameTemplateIdSchema = z.enum(["collect-and-run", "boss-dodge"]);

/** 特殊ルール(モディファイア)IDの配列。未知IDは弾き、壊れていたら空配列に補正する。 */
export const GameModifiersSchema = z.array(z.enum(MODIFIER_IDS)).catch([]);
export const GameDifficultySchema = z.enum(["easy", "normal", "chaos"]);
export const VideoDurationSchema = z.enum(["shorts", "long"]);
export const GeneratedBySchema = z.enum([
  "local",
  "mock",
  "openai",
  "claude",
  "gemini",
  "openrouter",
]);

const numField = (def: number, min: number, max: number) =>
  z.coerce.number().min(min).max(max).catch(def);

const optionalNum = (min: number, max: number) =>
  z.coerce.number().min(min).max(max).optional().catch(undefined);

export const GameParamsSchema = z.object({
  timeLimit: numField(60, 10, 600),
  itemCount: numField(8, 0, 40),
  enemyCount: numField(2, 0, 12),
  enemySpeed: numField(3.2, 0.5, 12),
  playerSpeed: numField(5.4, 1, 14),
  playerHp: numField(3, 1, 20),
  bossHp: optionalNum(1, 200),
  obstacleCount: optionalNum(0, 30),
  chaosLevel: optionalNum(0, 10),
});

const str = (def: string) => z.string().catch(def);
const strArr = z.array(z.string()).catch([]);

// ---- VisualSpec (見た目定義) ----

const ColorPaletteSchema = z
  .object({
    primary: z.string().catch("#ff4757"),
    secondary: z.string().catch("#7a1020"),
    accent: z.string().catch("#ffd23f"),
  })
  .catch({ primary: "#ff4757", secondary: "#7a1020", accent: "#ffd23f" });

const VisualPartsSpecSchema = z
  .object({
    eyes: z.boolean().optional().catch(undefined),
    mouth: z.boolean().optional().catch(undefined),
    legs: z.coerce.number().min(0).max(12).optional().catch(undefined),
    arms: z.coerce.number().min(0).max(8).optional().catch(undefined),
    horns: z.boolean().optional().catch(undefined),
    wheels: z.coerce.number().min(0).max(8).optional().catch(undefined),
    antenna: z.boolean().optional().catch(undefined),
    buttons: z.boolean().optional().catch(undefined),
    spikes: z.boolean().optional().catch(undefined),
    tentacles: z.coerce.number().min(0).max(10).optional().catch(undefined),
    sauceLines: z.boolean().optional().catch(undefined),
    clockFace: z.boolean().optional().catch(undefined),
    vendingButtons: z.boolean().optional().catch(undefined),
    foodToppings: z.boolean().optional().catch(undefined),
    beak: z.boolean().optional().catch(undefined),
    stripes: z.boolean().optional().catch(undefined),
    tail: z.boolean().optional().catch(undefined),
    hat: z.boolean().optional().catch(undefined),
  })
  .catch({});

export const VisualSpecSchema = z.object({
  label: z.string().catch(""),
  archetype: z
    .enum([
      "food",
      "animal",
      "machine",
      "humanoid",
      "ghost",
      "object",
      "vehicle",
      "slime",
      "plant",
      "unknown",
    ])
    .catch("unknown"),
  bodyShape: z
    .enum(["sphere", "box", "capsule", "cylinder", "stack", "flat", "irregular", "torus"])
    .catch("sphere"),
  colorPalette: ColorPaletteSchema,
  parts: VisualPartsSpecSchema,
  scale: z.coerce.number().min(0.2).max(3).catch(1),
  animationStyle: z
    .enum(["bounce", "float", "spin", "wobble", "stomp", "roll", "idle"])
    .catch("idle"),
  modelUrl: z.string().optional().catch(undefined),
  modelScale: z.coerce.number().min(0.1).max(10).optional().catch(undefined),
});

/** visualsはoptional。壊れていたらundefinedに落とし、利用側がresolveVisualsで補完する。 */
const GameVisualsSchema = z
  .object({
    player: VisualSpecSchema,
    enemy: VisualSpecSchema,
    item: VisualSpecSchema,
    boss: VisualSpecSchema.optional().catch(undefined),
  })
  .optional()
  .catch(undefined);

/** AIレスポンス用: 一部の役割だけでも受け取れるゆるいvisualsスキーマ */
const LooseGameVisualsSchema = z
  .object({
    player: VisualSpecSchema.optional().catch(undefined),
    enemy: VisualSpecSchema.optional().catch(undefined),
    item: VisualSpecSchema.optional().catch(undefined),
    boss: VisualSpecSchema.optional().catch(undefined),
  })
  .optional()
  .catch(undefined);

/**
 * 保存・復元用のスキーマ。
 * 不正な値はcatchでdefault値に補正されるため、parseはほぼ常に成功する。
 */
export const GameIdeaSchema = z.object({
  id: z.string().min(1),
  sourceComment: str(""),

  title: str("無題のゲーム"),
  template: GameTemplateIdSchema.catch("collect-and-run"),
  genre: str("アクション"),
  concept: str(""),

  playerGoal: str(""),
  enemy: str("謎の生物"),
  item: str("コイン"),

  winCondition: str(""),
  loseCondition: str(""),
  specialRule: str(""),

  difficulty: GameDifficultySchema.catch("normal"),
  duration: VideoDurationSchema.catch("long"),

  videoHook: str(""),
  highlightMoment: str(""),

  youtubeTitles: strArr,
  thumbnailTexts: strArr,
  introScript: str(""),
  reactionLines: strArr,
  winLine: str(""),
  loseLine: str(""),
  outroScript: str(""),
  nextEpisodePrompt: str(""),

  gameParams: GameParamsSchema.catch({
    timeLimit: 60,
    itemCount: 8,
    enemyCount: 2,
    enemySpeed: 3.2,
    playerSpeed: 5.4,
    playerHp: 3,
  }),

  modifiers: GameModifiersSchema,

  visuals: GameVisualsSchema,

  generatedBy: GeneratedBySchema.catch("local"),
  createdAt: str(new Date(0).toISOString()),
});

/**
 * AIレスポンス検証用のゆるいスキーマ。
 * 全フィールドoptionalで、型が合わない値はundefinedに落とす。
 */
export const LooseGameIdeaSchema = z.object({
  title: z.string().optional().catch(undefined),
  template: GameTemplateIdSchema.optional().catch(undefined),
  genre: z.string().optional().catch(undefined),
  concept: z.string().optional().catch(undefined),
  playerGoal: z.string().optional().catch(undefined),
  enemy: z.string().optional().catch(undefined),
  item: z.string().optional().catch(undefined),
  winCondition: z.string().optional().catch(undefined),
  loseCondition: z.string().optional().catch(undefined),
  specialRule: z.string().optional().catch(undefined),
  videoHook: z.string().optional().catch(undefined),
  highlightMoment: z.string().optional().catch(undefined),
  youtubeTitles: z.array(z.string()).optional().catch(undefined),
  thumbnailTexts: z.array(z.string()).optional().catch(undefined),
  introScript: z.string().optional().catch(undefined),
  reactionLines: z.array(z.string()).optional().catch(undefined),
  winLine: z.string().optional().catch(undefined),
  loseLine: z.string().optional().catch(undefined),
  outroScript: z.string().optional().catch(undefined),
  nextEpisodePrompt: z.string().optional().catch(undefined),
  gameParams: GameParamsSchema.partial().optional().catch(undefined),
  modifiers: z.array(z.enum(MODIFIER_IDS)).optional().catch(undefined),
  visuals: LooseGameVisualsSchema,
});

export type LooseGameIdea = z.infer<typeof LooseGameIdeaSchema>;

function nonEmpty(v: string | undefined, fallback: string): string {
  return v && v.trim().length > 0 ? v.trim() : fallback;
}

/**
 * AIが返した見た目とローカル辞書の見た目をハイブリッドにマージする。
 * 方針:
 *  - ローカル辞書にヒットした見た目(archetypeがunknown以外)は手調整済みなので優先
 *  - 辞書から漏れた語(unknown)はAIの提案で置き換える
 *  - playerは視認性優先のためAIに任せない
 *  - AIにmodelUrlは指定させない(モデルはローカルのregistry管理)
 */
function mergeVisuals(
  loose:
    | {
        player?: VisualSpec;
        enemy?: VisualSpec;
        item?: VisualSpec;
        boss?: VisualSpec;
      }
    | undefined,
  base: GameIdea["visuals"],
  labels: { enemy: string; item: string }
): GameIdea["visuals"] {
  if (!loose) return base;

  const pick = (
    ai: VisualSpec | undefined,
    local: VisualSpec | undefined,
    fallbackLabel: string
  ): VisualSpec | undefined => {
    const localMissed = !local || local.archetype === "unknown";
    if (!ai || !localMissed) return local;
    return applyModelRegistry({
      ...ai,
      label: ai.label?.trim() ? ai.label.trim() : fallbackLabel,
      modelUrl: undefined,
      modelScale: undefined,
    } as VisualSpec);
  };

  // baseは常にLocalRuleProviderが用意する。無い異常系はresolveVisualsに任せる。
  if (!base) return undefined;
  const enemy = pick(loose.enemy as VisualSpec | undefined, base.enemy, labels.enemy);
  const item = pick(loose.item as VisualSpec | undefined, base.item, labels.item);
  const boss = pick(loose.boss as VisualSpec | undefined, base.boss, labels.enemy);
  return { ...base, enemy: enemy ?? base.enemy, item: item ?? base.item, boss: boss ?? base.boss };
}

function padList(v: string[] | undefined, fallback: string[], count: number): string[] {
  const cleaned = (v ?? []).map((s) => s.trim()).filter(Boolean);
  const merged = [...cleaned];
  for (const f of fallback) {
    if (merged.length >= count) break;
    if (!merged.includes(f)) merged.push(f);
  }
  return merged.slice(0, Math.max(count, cleaned.length));
}

/**
 * AIの出力(raw)をzodで検証し、欠けている値・壊れた値を
 * LocalRuleProviderが作ったbaseで補ってGameIdeaを完成させる。
 */
export function mergeIdeaWithBase(
  raw: unknown,
  base: GameIdea,
  generatedBy: GameIdea["generatedBy"]
): GameIdea {
  let loose: LooseGameIdea = {};
  try {
    loose = LooseGameIdeaSchema.parse(raw ?? {});
  } catch {
    loose = {};
  }
  return {
    ...base,
    title: nonEmpty(loose.title, base.title),
    template: loose.template ?? base.template,
    genre: nonEmpty(loose.genre, base.genre),
    concept: nonEmpty(loose.concept, base.concept),
    playerGoal: nonEmpty(loose.playerGoal, base.playerGoal),
    enemy: nonEmpty(loose.enemy, base.enemy),
    item: nonEmpty(loose.item, base.item),
    winCondition: nonEmpty(loose.winCondition, base.winCondition),
    loseCondition: nonEmpty(loose.loseCondition, base.loseCondition),
    specialRule: nonEmpty(loose.specialRule, base.specialRule),
    videoHook: nonEmpty(loose.videoHook, base.videoHook),
    highlightMoment: nonEmpty(loose.highlightMoment, base.highlightMoment),
    youtubeTitles: padList(loose.youtubeTitles, base.youtubeTitles, 5),
    thumbnailTexts: padList(loose.thumbnailTexts, base.thumbnailTexts, 5),
    introScript: nonEmpty(loose.introScript, base.introScript),
    reactionLines: padList(loose.reactionLines, base.reactionLines, 5),
    winLine: nonEmpty(loose.winLine, base.winLine),
    loseLine: nonEmpty(loose.loseLine, base.loseLine),
    outroScript: nonEmpty(loose.outroScript, base.outroScript),
    nextEpisodePrompt: nonEmpty(loose.nextEpisodePrompt, base.nextEpisodePrompt),
    gameParams: { ...base.gameParams, ...(loose.gameParams ?? {}) },
    modifiers: loose.modifiers ?? base.modifiers,
    visuals: mergeVisuals(loose.visuals, base.visuals, {
      enemy: nonEmpty(loose.enemy, base.enemy),
      item: nonEmpty(loose.item, base.item),
    }),
    generatedBy,
  };
}

/** localStorageから読んだ生データをGameIdeaに復元する。壊れていたらnull。 */
export function parseStoredIdea(raw: unknown): GameIdea | null {
  try {
    return GameIdeaSchema.parse(raw) as GameIdea;
  } catch {
    return null;
  }
}
