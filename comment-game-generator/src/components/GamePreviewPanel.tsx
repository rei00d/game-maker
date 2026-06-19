import { useEffect, useState } from "react";
import { useAppStore } from "../store/appStore";
import { GameRuntime } from "../game/GameRuntime";
import { getTemplateDefinition } from "../game/templateRegistry";

const MODEL_GEN_LABEL: Record<string, string | null> = {
  idle: null,
  generating: "🧊 AIモデル生成中…",
  done: "🧊 AIモデル適用済み",
  failed: "🧊 AIモデル生成失敗(プリミティブ表示)",
};

export function GamePreviewPanel() {
  const idea = useAppStore((s) => s.currentIdea);
  const aspect = useAppStore((s) => s.aspect);
  const modelGenStatus = useAppStore((s) => s.modelGenStatus);
  const [playing, setPlaying] = useState(false);

  // 別の企画を読み込んだらプレイ状態をリセット
  useEffect(() => {
    setPlaying(false);
  }, [idea?.id]);

  const aspectClass = aspect === "9:16" ? "stage-portrait" : "stage-landscape";

  return (
    <section className="panel panel-game">
      <h2 className="panel-title">
        🕹 Game Preview
        {idea && <span className="panel-title-sub">{idea.title}</span>}
        {MODEL_GEN_LABEL[modelGenStatus] && (
          <span className="modelgen-badge">{MODEL_GEN_LABEL[modelGenStatus]}</span>
        )}
      </h2>
      <div className={`stage-frame ${aspectClass}`}>
        {!idea ? (
          <div className="stage-placeholder">
            <p>まだ企画がありません。</p>
            <p>コメントを入力して Generate してください。</p>
          </div>
        ) : playing ? (
          <GameRuntime idea={idea} onExit={() => setPlaying(false)} />
        ) : (
          <div className="stage-placeholder">
            <div className="stage-game-title">{idea.title}</div>
            <div className="stage-game-meta">
              {getTemplateDefinition(idea.template).name} / 難易度 {idea.difficulty}
            </div>
            <p className="stage-game-goal">{idea.playerGoal}</p>
            <button
              className="btn btn-primary btn-big"
              onClick={() => setPlaying(true)}
            >
              ▶ Play Prototype
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
