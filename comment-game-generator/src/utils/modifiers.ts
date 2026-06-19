import type { GameModifier, GameModifierId, GameTemplateId } from "../types/gameIdea";

/**
 * モディファイアのカタログ。
 * 「テンプレート（遊びの骨格）はそのまま、コメントごとに手触りを変える」ための
 * ルール改変一覧。表示用メタ情報と「どのテンプレートで効くか」を持つ。
 */
export const MODIFIER_CATALOG: Record<GameModifierId, GameModifier> = {
  darkness: {
    id: "darkness",
    label: "暗闇",
    emoji: "🔦",
    description: "ステージが暗く、プレイヤーの周りしか見えない",
    templates: ["collect-and-run", "boss-dodge"],
  },
  slippery: {
    id: "slippery",
    label: "氷の床",
    emoji: "🧊",
    description: "床が滑る。急には止まれず、慣性で流れる",
    templates: ["collect-and-run", "boss-dodge"],
  },
  "double-time": {
    id: "double-time",
    label: "倍速世界",
    emoji: "⏩",
    description: "ゲーム全体の時間が加速する",
    templates: ["collect-and-run", "boss-dodge"],
  },
  swarm: {
    id: "swarm",
    label: "増殖する敵",
    emoji: "👾",
    description: "時間経過で敵がどんどん増える",
    templates: ["collect-and-run"],
  },
  "fleeing-items": {
    id: "fleeing-items",
    label: "逃げるアイテム",
    emoji: "💨",
    description: "近づくとアイテムが逃げ回る",
    templates: ["collect-and-run"],
  },
};

/** キーワード判定テーブル。最初にヒットした順でモディファイアを付与する。 */
const DETECTION: { id: GameModifierId; keywords: string[] }[] = [
  {
    id: "darkness",
    keywords: ["暗闇", "暗い", "真っ暗", "まっ暗", "停電", "夜", "見えな", "ライトなし", "ブラックアウト", "暗黒"],
  },
  {
    id: "slippery",
    keywords: ["滑る", "すべる", "つるつる", "ツルツル", "氷", "アイス", "スケート", "凍", "ぬるぬる"],
  },
  {
    id: "double-time",
    keywords: ["倍速", "2倍速", "２倍速", "高速", "爆速", "早送り", "超スピード", "スピードアップ"],
  },
  {
    id: "swarm",
    keywords: ["増え", "増殖", "わいて", "湧いて", "大量", "無限", "群れ", "次々", "どんどん来", "うじゃうじゃ"],
  },
  {
    id: "fleeing-items",
    keywords: ["逃げ回", "すばしっこ", "逃げるアイテム", "動き回る", "逃げ惑", "追いかけて集め"],
  },
];

/** 同時適用しすぎてカオスになりすぎないための上限 */
const MAX_MODIFIERS = 3;

/**
 * コメントから特殊ルールを抽出する。
 * detectTemplate / extractEnemy と同じ「ルールベース抽出」レイヤーの一員。
 */
export function detectModifiers(comment: string): GameModifierId[] {
  const found: GameModifierId[] = [];
  for (const { id, keywords } of DETECTION) {
    if (keywords.some((k) => comment.includes(k))) found.push(id);
    if (found.length >= MAX_MODIFIERS) break;
  }
  return found;
}

/** IDリストをカタログ項目に解決する（不正ID・重複は除去） */
export function getModifiers(ids: GameModifierId[] | undefined): GameModifier[] {
  if (!ids) return [];
  const seen = new Set<GameModifierId>();
  const out: GameModifier[] = [];
  for (const id of ids) {
    const m = MODIFIER_CATALOG[id];
    if (m && !seen.has(id)) {
      seen.add(id);
      out.push(m);
    }
  }
  return out;
}

/** HUD/企画表示用の短いラベル（例: "🧊氷の床 🔦暗闇"） */
export function modifierHintText(ids: GameModifierId[] | undefined): string {
  return getModifiers(ids)
    .map((m) => `${m.emoji}${m.label}`)
    .join(" ");
}

/**
 * テンプレートが毎フレーム安く読めるよう、IDリストを効果フラグに展開する。
 * このテンプレートで効かないモディファイアはここで除外される。
 */
export interface ModifierEffects {
  ids: Set<GameModifierId>;
  /** 1 = 等速。倍速世界で >1 になる */
  timeScale: number;
  /** 氷床: 慣性移動にする */
  slippery: boolean;
  /** 暗闇: 減光＋プレイヤー追従ライト */
  darkness: boolean;
  /** 増殖: 敵が時間で湧く（collect-and-run専用） */
  swarm: boolean;
  /** 逃げるアイテム（collect-and-run専用） */
  fleeingItems: boolean;
}

export function resolveModifierEffects(
  ids: GameModifierId[] | undefined,
  template: GameTemplateId
): ModifierEffects {
  const set = new Set<GameModifierId>();
  for (const id of ids ?? []) {
    const m = MODIFIER_CATALOG[id];
    if (m && m.templates.includes(template)) set.add(id);
  }
  return {
    ids: set,
    timeScale: set.has("double-time") ? 1.4 : 1,
    slippery: set.has("slippery"),
    darkness: set.has("darkness"),
    swarm: set.has("swarm"),
    fleeingItems: set.has("fleeing-items"),
  };
}
