import type { AIProvider, GenerateGameIdeaInput } from "./AIProvider";
import type {
  GameDifficulty,
  GameIdea,
  GameParams,
  GameTemplateId,
  VideoDuration,
} from "../types/gameIdea";
import {
  detectTemplate,
  extractEnemy,
  extractItem,
  hashString,
  seededPick,
  FALLBACK_ENEMIES,
  FALLBACK_ITEMS,
  FALLBACK_WEAPONS,
} from "../utils/textExtract";
import { generateGameTitle } from "../utils/titleGenerator";
import { buildYoutubeKit } from "../utils/youtubeCopyGenerator";
import { buildVisualsForIdea } from "../utils/visualSpecGenerator";
import { detectModifiers, getModifiers } from "../utils/modifiers";
import { TEMPLATE_DEFAULT_PARAMS, clamp } from "../utils/defaults";
import { getDifficultyTuning } from "../game/systems/difficulty";

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `idea-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

function buildParams(
  template: GameTemplateId,
  difficulty: GameDifficulty,
  duration: VideoDuration
): GameParams {
  const base = TEMPLATE_DEFAULT_PARAMS[template];
  const t = getDifficultyTuning(difficulty);
  const shorts = duration === "shorts";

  if (template === "boss-dodge") {
    return {
      timeLimit: Math.round((shorts ? 90 : 150) * t.timeMul),
      itemCount: 0,
      enemyCount: 1,
      enemySpeed: clamp(base.enemySpeed * t.enemySpeedMul, 0.5, 12),
      playerSpeed: base.playerSpeed,
      playerHp: Math.max(1, base.playerHp + t.playerHpBonus),
      bossHp: Math.round((base.bossHp ?? 20) * t.bossHpMul),
      obstacleCount: 0,
      chaosLevel: t.chaosLevel,
    };
  }
  return {
    timeLimit: Math.round((shorts ? 45 : 75) * t.timeMul),
    itemCount: shorts ? 6 : 10,
    enemyCount: Math.max(1, Math.round(base.enemyCount * t.enemyCountMul)),
    enemySpeed: clamp(base.enemySpeed * t.enemySpeedMul, 0.5, 12),
    playerSpeed: base.playerSpeed,
    playerHp: Math.max(1, base.playerHp + t.playerHpBonus),
    obstacleCount: Math.round((base.obstacleCount ?? 8) * (1 + t.chaosLevel * 0.15)),
    chaosLevel: t.chaosLevel,
  };
}

/**
 * APIキー不要・常に動くProvider。
 * コメントから敵/アイテムを抽出し、ルールベースでGameIdeaを組み立てる。
 * 他のProviderが失敗したときのフォールバックでもある。
 */
export class LocalRuleProvider implements AIProvider {
  name = "local";

  /** 同期版。サンプル生成やフォールバックで使う。 */
  generateSync(input: GenerateGameIdeaInput): GameIdea {
    const comment = (input.comment ?? "").trim() || "なんか面白いゲーム";
    const seed = hashString(comment + input.difficulty + input.duration);

    const template = detectTemplate(comment);
    const isBoss = template === "boss-dodge";

    const enemy =
      extractEnemy(comment) ?? seededPick(FALLBACK_ENEMIES, seed, 11);
    const item =
      extractItem(comment) ??
      (isBoss
        ? seededPick(FALLBACK_WEAPONS, seed, 13)
        : seededPick(FALLBACK_ITEMS, seed, 17));

    const modifiers = detectModifiers(comment);
    const modifierRule = getModifiers(modifiers)
      .map((m) => `${m.label}（${m.description}）`)
      .join(" / ");

    const title = generateGameTitle(template, enemy, item, seed);
    const kit = buildYoutubeKit({
      title,
      enemy,
      item,
      template,
      comment,
      difficulty: input.difficulty,
      seed,
    });

    const idea: GameIdea = {
      id: newId(),
      sourceComment: comment,

      title,
      template,
      genre: isBoss ? "ボス戦アクション" : "逃走系アクション",
      concept: isBoss
        ? `巨大化した${enemy}の攻撃をかいくぐり、${item}で討伐する短編アクション`
        : `${enemy}から逃げつつ${item}を全部集める短編アクション`,

      playerGoal: isBoss
        ? `${enemy}の攻撃を避けながら反撃し、HPを削り切る`
        : `${enemy}に捕まる前に${item}をすべて集める`,
      enemy,
      item,

      winCondition: isBoss ? `${enemy}のHPを0にする` : `${item}をすべて集める`,
      loseCondition: isBoss
        ? "プレイヤーのHPが0になる"
        : `${enemy}に捕まってHPが0になる（または時間切れ）`,
      specialRule: [
        isBoss
          ? "HP50%以下で第二形態になり、攻撃が激化する"
          : "アイテムを取るたびに敵が少し速くなり、最後の1個で本気を出す",
        modifierRule ? `コメント特殊ルール: ${modifierRule}` : "",
      ]
        .filter(Boolean)
        .join(" / "),

      difficulty: input.difficulty,
      duration: input.duration,

      videoHook: isBoss
        ? "倒したと思ったら第二形態が始まります"
        : "最後の1個で敵が豹変します",
      highlightMoment: isBoss
        ? "予兆ギリギリで回避してからの反撃ラッシュ"
        : `残り1個の${item}を目の前に${enemy}と鉢合わせする瞬間`,

      ...kit,

      gameParams: buildParams(template, input.difficulty, input.duration),

      modifiers,

      visuals: buildVisualsForIdea(enemy, item, isBoss),

      generatedBy: "local",
      createdAt: new Date().toISOString(),
    };
    return idea;
  }

  async generateGameIdea(input: GenerateGameIdeaInput): Promise<GameIdea> {
    return this.generateSync(input);
  }
}

export const localRuleProvider = new LocalRuleProvider();
