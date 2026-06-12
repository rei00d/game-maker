import type { AIProvider, GenerateGameIdeaInput } from "./AIProvider";
import type { GameIdea } from "../types/gameIdea";
import { buildVisualsForIdea } from "../utils/visualSpecGenerator";

/**
 * 開発・テスト用。常に固定のGameIdeaを返す。
 * UIやゲーム画面の動作確認に使う。
 */
export class MockAIProvider implements AIProvider {
  name = "mock";

  async generateGameIdea(input: GenerateGameIdeaInput): Promise<GameIdea> {
    const idea: GameIdea = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `mock-${Date.now()}`,
      sourceComment: input.comment || "カニから逃げながらラーメンを集めるゲーム",

      title: "カニラーメンパニック",
      template: "collect-and-run",
      genre: "逃走系アクション",
      concept: "カニから逃げつつラーメンを全部集める短編アクション",

      playerGoal: "カニに捕まる前にラーメンをすべて集める",
      enemy: "カニ",
      item: "ラーメン",

      winCondition: "ラーメンをすべて集める",
      loseCondition: "カニに捕まってHPが0になる（または時間切れ）",
      specialRule: "アイテムを取るたびに敵が少し速くなり、最後の1個で本気を出す",

      difficulty: input.difficulty,
      duration: input.duration,

      videoHook: "最後の1個でカニが豹変します",
      highlightMoment: "残り1個のラーメンを目の前にカニと鉢合わせする瞬間",

      youtubeTitles: [
        "【視聴者コメント】「カニから逃げながらラーメンを集めるゲーム」を本当に作ってみた",
        "カニから逃げながらラーメンを集めるだけの簡単なお仕事です（嘘）",
        "コメント通りに作ったら「カニラーメンパニック」が生まれた",
        "【検証】ラーメン全回収は可能なのか",
        "カニがガチすぎてラーメンどころじゃなかった",
      ],
      thumbnailTexts: [
        "カニが本気出した",
        "コメント主出てこい",
        "ラーメン争奪戦",
        "最後の1個が地獄",
        "視聴者の無茶ぶり",
      ],
      introScript:
        "はい、今回は視聴者コメント「カニから逃げながらラーメンを集めるゲーム」を本当にゲームにしてみました。\nタイトルは「カニラーメンパニック」。\nカニから逃げつつラーメンを全部集めたらクリア。…余裕でしょ。たぶん。それでは行きましょう。",
      reactionLines: [
        "え、速すぎない？",
        "ラーメンゲット！…って敵近い近い近い！",
        "最後の1個で地獄になった",
        "これコメント主のせいです",
        "障害物が味方なのか敵なのか分からん",
      ],
      winLine: "ラーメン全回収！思ったよりちゃんとゲームです",
      loseLine: "カニに捕まりました。もう無理です",
      outroScript:
        "というわけで「カニラーメンパニック」でした。\nコメント欄に無茶ぶりを書いてくれたら、次回ゲームにします。\n高評価とチャンネル登録もよろしくお願いします！",
      nextEpisodePrompt: "次回、視聴者の無茶ぶりがさらにエスカレートします。お楽しみに。",

      gameParams: {
        timeLimit: 60,
        itemCount: 8,
        enemyCount: 2,
        enemySpeed: 3.2,
        playerSpeed: 5.4,
        playerHp: 3,
        obstacleCount: 8,
        chaosLevel: 0,
      },

      visuals: buildVisualsForIdea("カニ", "ラーメン", false),

      generatedBy: "mock",
      createdAt: new Date().toISOString(),
    };
    return idea;
  }
}
