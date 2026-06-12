import type { GameIdea } from "../types/gameIdea";
import { useGameHudStore } from "./gameHudStore";

interface Props {
  idea: GameIdea;
}

/** 収録向けの大きめHUD。Canvasの上にHTMLで重ねる。 */
export function GameHUD({ idea }: Props) {
  const score = useGameHudStore((s) => s.score);
  const itemsCollected = useGameHudStore((s) => s.itemsCollected);
  const itemsTotal = useGameHudStore((s) => s.itemsTotal);
  const timeLeft = useGameHudStore((s) => s.timeLeft);
  const hp = useGameHudStore((s) => s.hp);
  const maxHp = useGameHudStore((s) => s.maxHp);
  const bossHp = useGameHudStore((s) => s.bossHp);
  const bossMaxHp = useGameHudStore((s) => s.bossMaxHp);
  const phase2 = useGameHudStore((s) => s.phase2);
  const message = useGameHudStore((s) => s.message);
  const controlsHint = useGameHudStore((s) => s.controlsHint);

  const isBoss = bossMaxHp != null && bossMaxHp > 0;
  const bossRatio = isBoss ? Math.max(0, (bossHp ?? 0) / bossMaxHp) : 0;

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-chip hud-time">
          ⏱ <strong>{timeLeft}</strong>
        </div>
        {isBoss ? (
          <div className="hud-bossbar-wrap">
            <div className="hud-bossbar-label">
              {idea.enemy} {phase2 && <span className="hud-phase2">第二形態</span>}
            </div>
            <div className="hud-bossbar">
              <div
                className={`hud-bossbar-fill${phase2 ? " phase2" : ""}`}
                style={{ width: `${bossRatio * 100}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="hud-chip hud-items">
            🟡 {itemsCollected} / {itemsTotal}
          </div>
        )}
        <div className="hud-chip hud-score">
          SCORE <strong>{score}</strong>
        </div>
      </div>

      {message && (
        <div className={`hud-message tone-${message.tone}`}>{message.text}</div>
      )}

      <div className="hud-bottom">
        <div className="hud-hp">
          {Array.from({ length: Math.max(0, maxHp) }).map((_, i) => (
            <span key={i} className={i < hp ? "hp-on" : "hp-off"}>
              ♥
            </span>
          ))}
        </div>
        <div className="hud-controls">{controlsHint}</div>
      </div>
    </div>
  );
}
