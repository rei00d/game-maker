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
  | "irregular";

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
}

export interface GameVisuals {
  player: VisualSpec;
  enemy: VisualSpec;
  item: VisualSpec;
  boss?: VisualSpec;
}

export type VisualRole = "player" | "enemy" | "item" | "boss";
