import type { GameDifficulty, GameIdea, VideoDuration } from "../types/gameIdea";

export interface GenerateGameIdeaInput {
  comment: string;
  duration: VideoDuration;
  difficulty: GameDifficulty;
}

export interface AIProvider {
  name: string;
  generateGameIdea(input: GenerateGameIdeaInput): Promise<GameIdea>;
}

/**
 * 環境変数を読む。Viteの制約上 VITE_ プレフィックス付きでも読めるようにする。
 */
export function readEnv(name: string): string | undefined {
  const env = import.meta.env as Record<string, string | undefined>;
  const v = env[name] ?? env[`VITE_${name}`];
  return v && String(v).trim().length > 0 ? String(v).trim() : undefined;
}

/**
 * 外部AIに渡す共通プロンプト。
 * AIの仕事は「コメントをGameIdea JSONに変換すること」だけで、
 * ゲームコードは書かせない。
 */
export function buildIdeaPrompt(input: GenerateGameIdeaInput): string {
  return [
    "あなたはYouTube向けミニゲーム企画ジェネレーターです。",
    "次の視聴者コメントを、既存のゲームテンプレートに流し込むためのJSONに変換してください。",
    "",
    `視聴者コメント: ${input.comment}`,
    `動画尺: ${input.duration}`,
    `難易度: ${input.difficulty}`,
    "",
    'templateは必ず "collect-and-run" (敵から逃げつつアイテムを集める) か "boss-dodge" (大型ボスの攻撃を避けつつ攻撃する) のどちらかにしてください。',
    "既存ゲーム・既存キャラクター・固有名詞は使わず、オリジナルの内容にしてください。",
    "",
    "modifiersには、コメントの内容に合う特殊ルールを次のIDから0〜3個選んで配列で入れてください（無理に付けず、コメントに合うものだけ）:",
    '- "darkness": 暗闇・停電・夜など「見えない」系',
    '- "slippery": 氷・滑る・つるつる系（床が滑る）',
    '- "double-time": 倍速・高速・爆速系（時間が加速）',
    '- "swarm": 敵が増殖・大量発生する系（collect-and-runでのみ有効）',
    '- "fleeing-items": アイテムが逃げ回る系（collect-and-runでのみ有効）',
    "",
    "visualsには敵・アイテム・ボスの「見た目の組み立て方」を書いてください。",
    "見た目はThree.jsのプリミティブ形状で組み立てられるため、次の語彙だけで表現してください:",
    '- archetype: "food" | "animal" | "machine" | "humanoid" | "ghost" | "object" | "vehicle" | "slime" | "plant" | "unknown"',
    '- bodyShape: "sphere" | "box" | "capsule" | "cylinder" | "stack"(雪だるま型) | "flat"(平たい板) | "irregular"(もこもこ) | "torus"(穴あきリング。ちくわ・ドーナツ等)',
    "- parts(必要なものだけtrue/数値): eyes, mouth, legs(本数), arms(本数), horns, wheels(個数), antenna, buttons(ドア線+取っ手), spikes, tentacles(本数), sauceLines(ソース線), clockFace(時計の文字盤), vendingButtons(自販機前面), foodToppings, beak(くちばし), stripes(横縞・焼き色), tail(しっぽ), hat(帽子)",
    '- animationStyle: "bounce" | "float" | "spin" | "wobble" | "stomp" | "roll" | "idle"',
    "- colorPaletteは16進カラーコードで、その物体の実際の色に近づけてください。",
    "playerの見た目は出力不要です。modelUrlは指定しないでください。",
    "",
    "出力は次のキーを持つJSONオブジェクトのみ。説明文やコードブロック記号は不要です。",
    "",
    JSON.stringify(
      {
        title: "ゲームタイトル",
        template: "collect-and-run",
        genre: "ジャンル",
        concept: "一言コンセプト",
        playerGoal: "プレイヤーの目的",
        enemy: "敵または障害物",
        item: "集めるアイテムまたは武器",
        winCondition: "勝利条件",
        loseCondition: "敗北条件",
        specialRule: "特殊ルール",
        videoHook: "動画向けオチ",
        highlightMoment: "見どころ",
        youtubeTitles: ["YouTubeタイトル案を5個"],
        thumbnailTexts: ["サムネ文言を5個"],
        introScript: "冒頭10秒の台本",
        reactionLines: ["プレイ中リアクション例を5個"],
        winLine: "勝利時の一言",
        loseLine: "敗北時の一言",
        outroScript: "締めのコメント誘導文",
        nextEpisodePrompt: "次回予告文",
        gameParams: {
          timeLimit: 60,
          itemCount: 8,
          enemyCount: 2,
          enemySpeed: 3.2,
          playerSpeed: 5.4,
          playerHp: 3,
          bossHp: 20,
          obstacleCount: 8,
          chaosLevel: 0,
        },
        modifiers: [],
        visuals: {
          enemy: {
            label: "敵の名前",
            archetype: "animal",
            bodyShape: "sphere",
            colorPalette: { primary: "#e63946", secondary: "#a4242f", accent: "#ffd166" },
            parts: { eyes: true, legs: 6, arms: 2 },
            scale: 1,
            animationStyle: "bounce",
          },
          item: {
            label: "アイテムの名前",
            archetype: "food",
            bodyShape: "torus",
            colorPalette: { primary: "#e8c79e", secondary: "#b67c4f", accent: "#fff3c4" },
            parts: { stripes: true },
            scale: 1,
            animationStyle: "idle",
          },
          boss: {
            label: "ボスの名前(boss-dodgeのときのみ)",
            archetype: "machine",
            bodyShape: "box",
            colorPalette: { primary: "#d62828", secondary: "#22223b", accent: "#f1faee" },
            parts: { eyes: true, vendingButtons: true, legs: 2 },
            scale: 1,
            animationStyle: "stomp",
          },
        },
      },
      null,
      2
    ),
  ].join("\n");
}

/** AIレスポンス文字列から最初のJSONオブジェクトを取り出してparseする */
export function extractJsonBlock(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("AIレスポンスにJSONが含まれていません");
  }
  return JSON.parse(text.slice(start, end + 1));
}
