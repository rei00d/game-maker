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
