import type { VisualSpec } from "../types/visualSpec";

/**
 * 外部3Dモデル(glTF/glb)のレジストリ。
 *
 * public/models/ にファイルを置き、ここにキーワードとパスを登録すると、
 * そのキーワードを含む敵・ボス・アイテムは自動的にモデル表示になる。
 * モデルが404などで読み込めない場合は、自動的にプリミティブ生成へ
 * フォールバックするので、登録したまま消しても壊れない。
 *
 * 登録例:
 *   { keys: ["カニ", "蟹"], url: "/models/crab.glb", scale: 1.1 },
 *
 * モデルはCC0など、YouTube収益化動画で使えるライセンスのものを使うこと。
 */
export interface ModelRegistryEntry {
  keys: string[];
  url: string;
  /** 正規化(身長1)後の追加スケール。省略時1 */
  scale?: number;
}

export const MODEL_REGISTRY: ModelRegistryEntry[] = [
  // サンプル: scripts/makeChikuwaModel.mjs で生成した自前モデル
  { keys: ["ちくわ", "チクワ", "竹輪"], url: "/models/chikuwa.gltf" },
];

export function findModelForLabel(label: string): ModelRegistryEntry | null {
  const l = (label ?? "").trim();
  if (!l) return null;
  return MODEL_REGISTRY.find((e) => e.keys.some((k) => l.includes(k))) ?? null;
}

/** specにレジストリのモデルURLを適用する(すでにmodelUrlがあれば触らない) */
export function applyModelRegistry(spec: VisualSpec): VisualSpec {
  if (spec.modelUrl) return spec;
  const entry = findModelForLabel(spec.label);
  if (!entry) return spec;
  return { ...spec, modelUrl: entry.url, modelScale: entry.scale ?? spec.modelScale };
}
