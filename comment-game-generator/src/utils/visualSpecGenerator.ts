import type { GameIdea } from "../types/gameIdea";
import type {
  GameVisuals,
  VisualAnimationStyle,
  VisualBodyShape,
  VisualRole,
  VisualSpec,
} from "../types/visualSpec";
import { hashString, seededPick } from "./textExtract";
import { applyModelRegistry } from "./modelRegistry";

type SpecCore = Omit<VisualSpec, "label" | "scale"> & { scale?: number };

interface KeywordRule {
  keys: string[];
  build: (seed: number) => SpecCore;
}

/**
 * 日本語キーワード → 見た目ルール。
 * 上にあるルールほど優先される。
 * 新しい見た目パターンを追加するときは、ここにルールを足すだけでよい。
 */
const RULES: KeywordRule[] = [
  {
    keys: ["カニ", "かに", "蟹", "ザリガニ", "エビ", "えび"],
    build: () => ({
      archetype: "animal",
      bodyShape: "sphere",
      colorPalette: { primary: "#e63946", secondary: "#a4242f", accent: "#ffd166" },
      parts: { eyes: true, mouth: true, legs: 6, arms: 2 },
      animationStyle: "bounce",
    }),
  },
  {
    keys: ["たこ焼", "タコ焼", "たこやき"],
    build: () => ({
      archetype: "food",
      bodyShape: "sphere",
      colorPalette: { primary: "#a06a35", secondary: "#52300f", accent: "#7fb069" },
      parts: { eyes: true, sauceLines: true, foodToppings: true },
      animationStyle: "wobble",
    }),
  },
  {
    keys: ["ちくわ", "チクワ", "竹輪", "ドーナツ", "浮き輪"],
    build: (seed) => ({
      archetype: "food",
      bodyShape: "torus",
      colorPalette: {
        primary: seed % 5 === 0 ? "#f4a261" : "#e8c79e",
        secondary: "#b67c4f",
        accent: "#fff3c4",
      },
      parts: { stripes: true },
      animationStyle: "wobble",
    }),
  },
  {
    keys: ["プリン"],
    build: () => ({
      archetype: "food",
      bodyShape: "cylinder",
      colorPalette: { primary: "#ffd23f", secondary: "#6b3e1e", accent: "#fff3c4" },
      parts: { eyes: true, mouth: true },
      animationStyle: "wobble",
    }),
  },
  {
    keys: ["目覚まし", "時計"],
    build: () => ({
      archetype: "machine",
      bodyShape: "sphere",
      colorPalette: { primary: "#ff6b6b", secondary: "#f5f5f5", accent: "#ffd23f" },
      parts: { clockFace: true, antenna: true, legs: 2 },
      animationStyle: "bounce",
    }),
  },
  {
    keys: ["自販機", "自動販売機", "販売機"],
    build: (seed) => ({
      archetype: "machine",
      bodyShape: "box",
      colorPalette: {
        primary: seed % 2 === 0 ? "#d62828" : "#1d6fb8",
        secondary: "#22223b",
        accent: "#f1faee",
      },
      parts: { eyes: true, vendingButtons: true, legs: 2 },
      animationStyle: "stomp",
    }),
  },
  {
    keys: ["冷蔵庫"],
    build: () => ({
      archetype: "machine",
      bodyShape: "box",
      colorPalette: { primary: "#e8f1f6", secondary: "#9fb4c4", accent: "#41546b" },
      parts: { eyes: true, buttons: true, legs: 2 },
      animationStyle: "stomp",
    }),
  },
  {
    keys: ["掃除機", "クリーナー"],
    build: () => ({
      archetype: "machine",
      bodyShape: "cylinder",
      colorPalette: { primary: "#5560a4", secondary: "#373f73", accent: "#ffd23f" },
      parts: { eyes: true, wheels: 2, antenna: true },
      animationStyle: "roll",
    }),
  },
  {
    keys: ["鳥", "とり", "カラス", "ニワトリ", "ひよこ", "ペンギン", "ハト", "すずめ"],
    build: (seed) => ({
      archetype: "animal",
      bodyShape: "sphere",
      colorPalette: {
        primary: seed % 2 === 0 ? "#fefae0" : "#5d7180",
        secondary: "#cdb98f",
        accent: "#f77f00",
      },
      parts: { eyes: true, beak: true, arms: 2, legs: 2 },
      animationStyle: "float",
    }),
  },
  {
    keys: ["猫", "ねこ", "ネコ", "犬", "いぬ", "イヌ", "クマ", "熊", "うさぎ", "ウサギ"],
    build: () => ({
      archetype: "animal",
      bodyShape: "stack",
      colorPalette: { primary: "#bc8a5f", secondary: "#8a5a3a", accent: "#fff" },
      parts: { eyes: true, mouth: true, horns: true, legs: 4 },
      animationStyle: "bounce",
    }),
  },
  {
    keys: ["店長", "店員", "おじさん", "おばさん", "先生", "巨人", "人間", "サラリーマン", "ヤンキー", "おじいちゃん", "おばあちゃん"],
    build: (seed) => ({
      archetype: "humanoid",
      bodyShape: "capsule",
      colorPalette: {
        primary: seededPick(["#e76f51", "#264653", "#6d597a", "#3a5a40"], seed, 5),
        secondary: "#22223b",
        accent: "#ffd166",
      },
      parts: { eyes: true, mouth: true, arms: 2, legs: 2 },
      animationStyle: "stomp",
    }),
  },
  {
    keys: ["ロボ", "メカ", "機械", "マシン"],
    build: () => ({
      archetype: "machine",
      bodyShape: "box",
      colorPalette: { primary: "#8d99ae", secondary: "#4a4e69", accent: "#ef233c" },
      parts: { eyes: true, antenna: true, buttons: true, arms: 2, legs: 2 },
      animationStyle: "stomp",
    }),
  },
  {
    keys: ["幽霊", "おばけ", "オバケ", "ゴースト", "謎の生物", "謎"],
    build: () => ({
      archetype: "ghost",
      bodyShape: "sphere",
      colorPalette: { primary: "#f1f3f5", secondary: "#ced4da", accent: "#9d4edd" },
      parts: { eyes: true, mouth: true, tentacles: 4 },
      animationStyle: "float",
    }),
  },
  {
    keys: ["雲", "くも"],
    build: () => ({
      archetype: "ghost",
      bodyShape: "irregular",
      colorPalette: { primary: "#f1faee", secondary: "#cfd8dc", accent: "#577590" },
      parts: { eyes: true },
      animationStyle: "float",
    }),
  },
  {
    keys: ["スライム", "ゼリー", "ぷよ"],
    build: () => ({
      archetype: "slime",
      bodyShape: "sphere",
      colorPalette: { primary: "#52b788", secondary: "#2d6a4f", accent: "#d8f3dc" },
      parts: { eyes: true, mouth: true },
      animationStyle: "wobble",
    }),
  },
  {
    keys: ["ラーメン", "うどん", "そば", "スープ", "丼"],
    build: () => ({
      archetype: "food",
      bodyShape: "cylinder",
      colorPalette: { primary: "#d62828", secondary: "#f6e7b2", accent: "#f1faee" },
      parts: {},
      animationStyle: "idle",
    }),
  },
  {
    keys: ["靴下", "ソックス"],
    build: (seed) => ({
      archetype: "object",
      bodyShape: "flat",
      colorPalette: {
        primary: seededPick(["#7d8cc4", "#e07a5f", "#81b29a"], seed, 9),
        secondary: "#f1f1f1",
        accent: "#fff",
      },
      parts: {},
      animationStyle: "idle",
    }),
  },
  {
    keys: ["レシート", "チケット", "伝票", "紙"],
    build: () => ({
      archetype: "object",
      bodyShape: "flat",
      colorPalette: { primary: "#ffffff", secondary: "#2b2d42", accent: "#8d99ae" },
      parts: {},
      animationStyle: "idle",
    }),
  },
  {
    keys: ["卵", "たまご", "タマゴ", "エッグ"],
    build: () => ({
      archetype: "food",
      bodyShape: "sphere",
      colorPalette: { primary: "#fffdf5", secondary: "#ffd23f", accent: "#f4a261" },
      parts: {},
      animationStyle: "idle",
    }),
  },
  {
    keys: ["ポテト", "フライ"],
    build: () => ({
      archetype: "food",
      bodyShape: "box",
      colorPalette: { primary: "#ffd23f", secondary: "#d62828", accent: "#f9e784" },
      parts: {},
      animationStyle: "idle",
    }),
  },
  {
    keys: ["スプーン", "フォーク", "おたま", "フライ返し", "ハリセン", "木の棒"],
    build: () => ({
      archetype: "object",
      bodyShape: "cylinder",
      colorPalette: { primary: "#cfd8dc", secondary: "#90a4ae", accent: "#ffffff" },
      parts: {},
      animationStyle: "spin",
    }),
  },
  {
    keys: ["花", "サボテン", "木", "草", "植物", "きのこ", "キノコ"],
    build: () => ({
      archetype: "plant",
      bodyShape: "cylinder",
      colorPalette: { primary: "#588157", secondary: "#3a5a40", accent: "#ff70a6" },
      parts: { eyes: true, spikes: true },
      animationStyle: "wobble",
    }),
  },
  {
    keys: ["車", "トラック", "バス", "電車", "バイク"],
    build: () => ({
      archetype: "vehicle",
      bodyShape: "box",
      colorPalette: { primary: "#d62828", secondary: "#22223b", accent: "#f1faee" },
      parts: { eyes: true, wheels: 4 },
      animationStyle: "roll",
    }),
  },
];

const FALLBACK_PALETTES = [
  { primary: "#e63946", secondary: "#a4242f", accent: "#ffd166" },
  { primary: "#2a9d8f", secondary: "#1d7268", accent: "#e9c46a" },
  { primary: "#9d4edd", secondary: "#6a2c91", accent: "#f1faee" },
  { primary: "#f4a261", secondary: "#b06f3b", accent: "#264653" },
  { primary: "#4cc9f0", secondary: "#2b86a8", accent: "#ffd23f" },
  { primary: "#ff70a6", secondary: "#c2487b", accent: "#ffffff" },
  { primary: "#8ac926", secondary: "#5f8f17", accent: "#1982c4" },
  { primary: "#ffca3a", secondary: "#c79a22", accent: "#6a4c93" },
];

const FALLBACK_SHAPES: VisualBodyShape[] = [
  "sphere",
  "box",
  "capsule",
  "cylinder",
  "stack",
  "irregular",
];

const FALLBACK_ANIMS: VisualAnimationStyle[] = [
  "bounce",
  "wobble",
  "float",
  "spin",
  "stomp",
];

/** ルールに当たらないlabel用。同じlabelなら必ず同じ見た目になる(deterministic)。 */
function buildUnknown(seed: number): SpecCore {
  return {
    archetype: "unknown",
    bodyShape: seededPick(FALLBACK_SHAPES, seed, 1),
    colorPalette: seededPick(FALLBACK_PALETTES, seed, 2),
    parts: {
      eyes: true,
      mouth: seed % 3 !== 0,
      spikes: seed % 4 === 0,
      antenna: seed % 5 === 1,
      horns: seed % 6 === 2,
      legs: seed % 2 === 0 ? 2 : undefined,
    },
    animationStyle: seededPick(FALLBACK_ANIMS, seed, 3),
  };
}

/** プレイヤーは視認性優先で常に青系 */
function buildPlayer(seed: number): SpecCore {
  return {
    archetype: "humanoid",
    bodyShape: "capsule",
    colorPalette: {
      primary: "#3b9bff",
      secondary: "#1d6fd0",
      accent: seededPick(FALLBACK_PALETTES, seed, 4).accent,
    },
    parts: { eyes: true, mouth: true, arms: 2, antenna: true },
    animationStyle: "idle",
  };
}

/**
 * 日本語label + 役割 → VisualSpec。
 * 判定できない場合もhashベースで決定的に色・形を決める。
 */
export function createVisualSpecFromText(label: string, role: VisualRole): VisualSpec {
  const cleaned = (label ?? "").trim();
  const seed = hashString(cleaned || role);

  let core: SpecCore;
  if (role === "player") {
    core = buildPlayer(seed);
  } else {
    const rule = RULES.find((r) => r.keys.some((k) => cleaned.includes(k)));
    core = rule ? rule.build(seed) : buildUnknown(seed);
  }

  // 役割ごとの補正
  const parts = { ...core.parts };
  if (role === "item") {
    // アイテムは「物」なので顔を付けない
    parts.eyes = false;
    parts.mouth = false;
  } else if ((role === "enemy" || role === "boss") && !parts.clockFace) {
    // 敵・ボスは原則顔があったほうが映える
    if (parts.eyes === undefined) parts.eyes = true;
  }

  const spec: VisualSpec = {
    label: cleaned || "？？？",
    archetype: core.archetype,
    bodyShape: core.bodyShape,
    colorPalette: core.colorPalette,
    parts,
    scale: core.scale ?? (core.archetype === "unknown" ? 0.9 + (seed % 5) * 0.05 : 1),
    animationStyle: core.animationStyle,
  };
  // 外部glTFモデルが登録されていれば付与する(プレイヤーは常にプリミティブ)
  return role === "player" ? spec : applyModelRegistry(spec);
}

/**
 * GameIdeaから完全なvisualsを取り出す。
 * visualsが無い古い履歴データでも、enemy/item名から自動生成して必ず揃える。
 */
export function resolveVisuals(idea: GameIdea): Required<Omit<GameVisuals, "boss">> & {
  boss: VisualSpec;
} {
  const v = idea.visuals;
  // 保存済みspecにも(後から登録された)外部モデルを反映できるよう、ここでもregistryを通す
  return {
    player: v?.player ?? createVisualSpecFromText("プレイヤー", "player"),
    enemy: v?.enemy
      ? applyModelRegistry(v.enemy)
      : createVisualSpecFromText(idea.enemy ?? "", "enemy"),
    item: v?.item
      ? applyModelRegistry(v.item)
      : createVisualSpecFromText(idea.item ?? "", "item"),
    boss: v?.boss
      ? applyModelRegistry(v.boss)
      : createVisualSpecFromText(idea.enemy ?? "", "boss"),
  };
}

/** Provider側でGameIdeaに埋め込むvisualsを作る */
export function buildVisualsForIdea(
  enemy: string,
  item: string,
  isBoss: boolean
): GameVisuals {
  return {
    player: createVisualSpecFromText("プレイヤー", "player"),
    enemy: createVisualSpecFromText(enemy, "enemy"),
    item: createVisualSpecFromText(item, "item"),
    boss: isBoss ? createVisualSpecFromText(enemy, "boss") : undefined,
  };
}
