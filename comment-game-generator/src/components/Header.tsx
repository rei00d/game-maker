import { useAppStore } from "../store/appStore";

export function Header() {
  const configuredProvider = useAppStore((s) => s.configuredProvider);
  const lastProviderUsed = useAppStore((s) => s.lastProviderUsed);
  const lastFallbackUsed = useAppStore((s) => s.lastFallbackUsed);
  const aspect = useAppStore((s) => s.aspect);
  const setAspect = useAppStore((s) => s.setAspect);

  return (
    <header className="header">
      <div className="header-title">
        <span className="header-logo">🎮</span>
        <h1>Comment Game Generator</h1>
        <span className="header-sub">視聴者コメント → 遊べる3Dミニゲーム</span>
      </div>
      <div className="header-status">
        <span className="status-chip">
          AI_PROVIDER: <strong>{configuredProvider}</strong>
        </span>
        <span className="status-chip">生成方式: テンプレート + GameIdea JSON</span>
        <span
          className={`status-chip ${lastFallbackUsed ? "status-warn" : "status-ok"}`}
          title="設定したProviderが失敗するとlocalに自動フォールバックします"
        >
          Local fallback:{" "}
          {lastProviderUsed == null
            ? "待機中"
            : lastFallbackUsed
              ? "発動中 (local使用)"
              : `未使用 (${lastProviderUsed})`}
        </span>
        <div className="aspect-toggle">
          <button
            className={`btn btn-small ${aspect === "16:9" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setAspect("16:9")}
          >
            🖥 16:9
          </button>
          <button
            className={`btn btn-small ${aspect === "9:16" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setAspect("9:16")}
          >
            📱 9:16
          </button>
        </div>
      </div>
    </header>
  );
}
