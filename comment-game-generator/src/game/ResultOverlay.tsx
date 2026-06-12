import type { GameIdea } from "../types/gameIdea";
import type { GameResult } from "../types/templates";

interface Props {
  idea: GameIdea;
  result: GameResult;
  onRestart: () => void;
  onExit: () => void;
}

/** 勝利/敗北の大きな演出 + 動画で使いやすい一言コメント */
export function ResultOverlay({ idea, result, onRestart, onExit }: Props) {
  const win = result.outcome === "win";
  return (
    <div className={`overlay result-overlay ${win ? "result-win" : "result-lose"}`}>
      <div className="result-banner">{win ? "VICTORY!!" : "GAME OVER"}</div>
      <div className="result-line">{win ? idea.winLine : idea.loseLine}</div>
      <div className="result-comment">「{result.comment}」</div>
      <div className="result-stats">
        <span>SCORE: {result.score}</span>
        {win && <span>残り {result.timeRemainingSec} 秒</span>}
      </div>
      <div className="result-buttons">
        <button className="btn btn-primary btn-big" onClick={onRestart}>
          🔄 リスタート
        </button>
        <button className="btn btn-ghost" onClick={onExit}>
          閉じる
        </button>
      </div>
    </div>
  );
}
