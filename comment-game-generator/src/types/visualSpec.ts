export type VisualArchetype =
  | "food"
  | "animal"
  | "machine"
  | "humanoid"
  | "ghost"
  | "object"
  | "vehicle"
  | "slime"
  | "plant"
  | "unknown";

export type VisualBodyShape =
  | "sphere"
  | "box"
  | "capsule"
  | "cylinder"
  | "stack"
  | "flat"
  | "irregular"
  | "torus";

export type VisualAnimationStyle =
  | "bounce"
  | "float"
  | "spin"
  | "wobble"
  | "stomp"
  | "roll"
  | "idle";

export interface VisualPartsSpec {
  eyes?: boolean;
  mouth?: boolean;
  legs?: number;
  arms?: number;
  horns?: boolean;
  wheels?: number;
  antenna?: boolean;
  buttons?: boolean;
  spikes?: boolean;
  tentacles?: number;
  sauceLines?: boolean;
  clockFace?: boolean;
  vendingButtons?: boolean;
  foodToppings?: boolean;
  beak?: boolean;
  /** 体に巻く横縞(焼き色・模様) */
  stripes?: boolean;
  /** 後ろに生えるしっぽ */
  tail?: boolean;
  /** 頭の上の帽子 */
  hat?: boolean;
}

export interface VisualSpec {
  label: string;
  archetype: VisualArchetype;
  bodyShape: VisualBodyShape;
  colorPalette: {
    primary: string;
    secondary: string;
    accent: string;
  };
  parts: VisualPartsSpec;
  scale: number;
  animationStyle: VisualAnimationStyle;

  /**
   * 外部3Dモデル(glTF/glb)のURL。設定されていればモデルを読み込み、
   * 読み込み失敗時はプリミティブ生成にフォールバックする。
   */
  modelUrl?: string;
  /** モデル正規化後の追加スケール(1=身長ぴったり) */
  modelScale?: number;
}

export interface GameVisuals {
  player: VisualSpec;
  enemy: VisualSpec;
  item: VisualSpec;
  boss?: VisualSpec;
}

export type VisualRole = "player" | "enemy" | "item" | "boss";
