import type { GameIdea } from "../types/gameIdea";
import { readEnv } from "../providers/AIProvider";

/**
 * テキスト→3Dモデル生成のアダプタ層(β)。
 *
 * 「多少時間がかかってもいいので、未知の語にもちゃんとした3Dモデルが欲しい」
 * という収録用途向け。生成には数十秒〜数分かかるため、Generateの結果表示や
 * プレイをブロックせず、裏で生成して完了したら差し替える。
 *
 * 注意:
 * - MESHY_API_KEY が無ければ何もしない(完全にオプトイン)
 * - 失敗してもアプリは落とさない(プリミティブ生成のまま)
 * - ブラウザから直接叩くためCORSで弾かれる環境がある。その場合はプロキシ経由にすること
 */
export interface ModelGenProvider {
  name: string;
  isAvailable(): boolean;
  /** モデルを生成してglb/gltfのURLを返す */
  generateModel(prompt: string): Promise<string>;
}

const POLL_INTERVAL_MS = 5000;
const POLL_TIMEOUT_MS = 5 * 60 * 1000;

/** Meshy text-to-3D adapter (https://docs.meshy.ai) */
export class MeshyModelGenProvider implements ModelGenProvider {
  name = "meshy";

  isAvailable(): boolean {
    return Boolean(readEnv("MESHY_API_KEY"));
  }

  async generateModel(prompt: string): Promise<string> {
    const apiKey = readEnv("MESHY_API_KEY");
    if (!apiKey) throw new Error("MESHY_API_KEY が設定されていません");
    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };

    const createRes = await fetch("https://api.meshy.ai/openapi/v2/text-to-3d", {
      method: "POST",
      headers,
      body: JSON.stringify({
        mode: "preview",
        prompt,
        art_style: "sculpture",
        should_remesh: true,
      }),
    });
    if (!createRes.ok) throw new Error(`Meshy API error: ${createRes.status}`);
    const created = await createRes.json();
    const taskId: string = created?.result ?? created?.id;
    if (!taskId) throw new Error("Meshy task idが取得できませんでした");

    const deadline = Date.now() + POLL_TIMEOUT_MS;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      const res = await fetch(`https://api.meshy.ai/openapi/v2/text-to-3d/${taskId}`, {
        headers,
      });
      if (!res.ok) throw new Error(`Meshy API error: ${res.status}`);
      const task = await res.json();
      if (task?.status === "SUCCEEDED") {
        const url: string | undefined = task?.model_urls?.glb ?? task?.model_urls?.gltf;
        if (!url) throw new Error("Meshyのレスポンスにモデル URLがありません");
        return url;
      }
      if (task?.status === "FAILED" || task?.status === "CANCELED") {
        throw new Error(`Meshy task ${task.status}`);
      }
    }
    throw new Error("Meshyモデル生成がタイムアウトしました");
  }
}

const provider: ModelGenProvider = new MeshyModelGenProvider();

export function isModelGenAvailable(): boolean {
  return provider.isAvailable();
}

// ---- label→モデルURLのキャッシュ(同じ敵を何度も生成しない) ----

const CACHE_KEY = "cgg.modelcache.v1";

function loadCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

function saveCache(cache: Record<string, string>): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore
  }
}

/**
 * labelに対応する生成モデルURLを返す。
 * キャッシュ済みなら即返し、未生成ならAIで生成する(数分かかることがある)。
 * 失敗・未設定時はnull(呼び出し側はプリミティブ生成のままでよい)。
 */
export async function generateModelForLabel(label: string): Promise<string | null> {
  const cleaned = (label ?? "").trim();
  if (!cleaned || !provider.isAvailable()) return null;

  const cache = loadCache();
  if (cache[cleaned]) return cache[cleaned];

  try {
    const prompt = `${cleaned}, cute cartoon character, simple shapes, game asset`;
    const url = await provider.generateModel(prompt);
    cache[cleaned] = url;
    saveCache(cache);
    return url;
  } catch (err) {
    console.warn("[CommentGameGenerator] 3Dモデル生成に失敗しました(プリミティブ表示を継続します):", err);
    return null;
  }
}

/**
 * GameIdeaの敵/ボスに生成モデルを適用した新しいGameIdeaを返す。
 * 生成できなかった場合はnull。
 */
export async function enrichIdeaWithGeneratedModel(
  idea: GameIdea
): Promise<GameIdea | null> {
  if (!idea.visuals) return null;
  const url = await generateModelForLabel(idea.enemy);
  if (!url) return null;
  return {
    ...idea,
    visuals: {
      ...idea.visuals,
      enemy: { ...idea.visuals.enemy, modelUrl: url },
      boss: idea.visuals.boss ? { ...idea.visuals.boss, modelUrl: url } : undefined,
    },
  };
}
