import { useCallback, useEffect, useRef, useState } from "react";
import type { GameIdea } from "../types/gameIdea";
import type { GameResult } from "../types/templates";
import { GameCanvas } from "./GameCanvas";
import { GameHUD } from "./GameHUD";
import { CountdownOverlay } from "./CountdownOverlay";
import { ResultOverlay } from "./ResultOverlay";

type Phase = "countdown" | "playing" | "finished";

interface Props {
  idea: GameIdea;
  onExit: () => void;
}

/**
 * ゲームのフェーズ管理（カウントダウン → プレイ → 結果 → リスタート）。
 * リスタートはrunIdを変えてテンプレートを丸ごと再マウントする。
 */
export function GameRuntime({ idea, onExit }: Props) {
  const [phase, setPhase] = useState<Phase>("countdown");
  const [count, setCount] = useState(3);
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCountdown = useCallback(() => {
    setPhase("countdown");
    setResult(null);
    setCount(3);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCount((c) => {
        if (c <= 0) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          setPhase("playing");
          return 0;
        }
        return c - 1;
      });
    }, 800);
  }, []);

  useEffect(() => {
    startCountdown();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startCountdown, runId]);

  const handleFinish = useCallback((r: GameResult) => {
    setResult(r);
    setPhase("finished");
  }, []);

  const handleRestart = useCallback(() => {
    setRunId((id) => id + 1);
  }, []);

  return (
    <div className="game-stage">
      <GameCanvas
        key={runId}
        idea={idea}
        paused={phase !== "playing"}
        onFinish={handleFinish}
      />
      <GameHUD idea={idea} />
      {phase === "countdown" && (
        <CountdownOverlay count={count} title={idea.title} />
      )}
      {phase === "finished" && result && (
        <ResultOverlay
          idea={idea}
          result={result}
          onRestart={handleRestart}
          onExit={onExit}
        />
      )}
      {phase === "playing" && (
        <button className="btn btn-ghost game-restart-btn" onClick={handleRestart}>
          🔄 リスタート
        </button>
      )}
    </div>
  );
}
