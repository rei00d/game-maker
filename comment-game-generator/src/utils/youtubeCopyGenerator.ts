import type { GameDifficulty, GameTemplateId } from "../types/gameIdea";
import { seededPick } from "./textExtract";

export interface YoutubeKit {
  youtubeTitles: string[];
  thumbnailTexts: string[];
  introScript: string;
  reactionLines: string[];
  winLine: string;
  loseLine: string;
  outroScript: string;
  nextEpisodePrompt: string;
}

interface KitInput {
  title: string;
  enemy: string;
  item: string;
  template: GameTemplateId;
  comment: string;
  difficulty: GameDifficulty;
  seed: number;
}

function shortComment(comment: string, max = 22): string {
  const c = comment.trim();
  return c.length <= max ? c : c.slice(0, max) + "…";
}

export function buildYoutubeKit(input: KitInput): YoutubeKit {
  const { title, enemy, item, template, comment, difficulty, seed } = input;
  const sc = shortComment(comment);
  const isBoss = template === "boss-dodge";

  const youtubeTitles = isBoss
    ? [
        `【視聴者コメント】「${sc}」を本当にゲームにしてみた`,
        `${enemy}が強すぎてゲームにならなかった件`,
        `コメント通りに作ったら「${title}」が生まれた`,
        `【検証】${enemy}に${item}だけで勝てるのか`,
        `${enemy}を倒すまで終われない動画`,
      ]
    : [
        `【視聴者コメント】「${sc}」を本当にゲームにしてみた`,
        `${enemy}から逃げながら${item}を集めるだけの簡単なお仕事です（嘘）`,
        `コメント通りに作ったら「${title}」が生まれた`,
        `【検証】${item}全回収は可能なのか`,
        `${enemy}がガチすぎて${item}どころじゃなかった`,
      ];

  const thumbnailTexts = isBoss
    ? [
        `${enemy}、強すぎ`,
        `コメント主出てこい`,
        `第二形態あります`,
        `視聴者の無茶ぶり`,
        `完全に地獄`,
      ]
    : [
        `${enemy}が本気出した`,
        `コメント主出てこい`,
        `${item}争奪戦`,
        `最後の1個が地獄`,
        `視聴者の無茶ぶり`,
      ];

  const difficultyLabel =
    difficulty === "chaos" ? "カオス難易度" : difficulty === "easy" ? "イージー" : "ノーマル";

  const introScript = [
    `はい、今回は視聴者コメント「${sc}」を本当にゲームにしてみました。`,
    `タイトルは「${title}」。難易度は${difficultyLabel}です。`,
    isBoss
      ? `相手はあの${enemy}。武器は${item}だけ。…正気か？それでは行きましょう。`
      : `${enemy}から逃げつつ${item}を全部集めたらクリア。…余裕でしょ。たぶん。それでは行きましょう。`,
  ].join("\n");

  const reactionLines = isBoss
    ? [
        "え、予兆あるのに避けられないんだけど",
        "第二形態は聞いてない！",
        "今だ！攻撃チャンス！",
        "急に本気出してきた",
        `${enemy}、性格悪すぎる`,
      ]
    : [
        "え、速すぎない？",
        `${item}ゲット！…って敵近い近い近い！`,
        "最後の1個で地獄になった",
        "これコメント主のせいです",
        "障害物が味方なのか敵なのか分からん",
      ];

  const winLine = isBoss
    ? `${enemy}討伐完了！なぜ勝てた？`
    : `${item}全回収！思ったよりちゃんとゲームです`;

  const loseLine = isBoss
    ? `${enemy}強すぎ…これコメント主のせいです`
    : `${enemy}に捕まりました。もう無理です`;

  const outroScript = [
    `というわけで「${title}」でした。`,
    `こんな感じで、コメント欄に「○○から逃げながら△△を集めるゲーム」とか「巨大○○と戦うゲーム」みたいな無茶ぶりを書いてくれたら、次回ゲームにします。`,
    `高評価とチャンネル登録もよろしくお願いします！`,
  ].join("\n");

  const nextPatterns = [
    `次回：「${enemy}、まさかの続編」。コメントの無茶ぶり、まだまだ募集中です。`,
    `次回はもっとひどいコメントを採用します。覚悟してください。`,
    `次回、視聴者の無茶ぶりがさらにエスカレートします。お楽しみに。`,
  ];

  return {
    youtubeTitles,
    thumbnailTexts,
    introScript,
    reactionLines,
    winLine,
    loseLine,
    outroScript,
    nextEpisodePrompt: seededPick(nextPatterns, seed, 7),
  };
}
