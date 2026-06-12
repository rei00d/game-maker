import { useState } from "react";
import { useAppStore } from "../store/appStore";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="btn btn-tiny btn-ghost"
      onClick={() => {
        navigator.clipboard?.writeText(text).then(
          () => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          },
          () => undefined
        );
      }}
    >
      {copied ? "✓ コピー済" : "📋 コピー"}
    </button>
  );
}

export function YouTubeKitPanel() {
  const idea = useAppStore((s) => s.currentIdea);

  if (!idea) {
    return (
      <section className="panel">
        <h2 className="panel-title">📺 YouTube Kit</h2>
        <p className="panel-empty">
          Generateすると、タイトル案・サムネ文言・台本がここに出ます。
        </p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h2 className="panel-title">📺 YouTube Kit</h2>

      <h3 className="kit-heading">
        タイトル案 <CopyButton text={idea.youtubeTitles.join("\n")} />
      </h3>
      <ul className="kit-list">
        {idea.youtubeTitles.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>

      <h3 className="kit-heading">
        サムネ文言 <CopyButton text={idea.thumbnailTexts.join("\n")} />
      </h3>
      <div className="thumb-chips">
        {idea.thumbnailTexts.map((t, i) => (
          <span className="thumb-chip" key={i}>
            {t}
          </span>
        ))}
      </div>

      <h3 className="kit-heading">
        冒頭10秒の台本 <CopyButton text={idea.introScript} />
      </h3>
      <pre className="kit-script">{idea.introScript}</pre>

      <h3 className="kit-heading">プレイ中リアクション例</h3>
      <ul className="kit-list">
        {idea.reactionLines.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>

      <h3 className="kit-heading">勝利 / 敗北の一言</h3>
      <div className="kit-winlose">
        <div className="kit-win">🏆 {idea.winLine}</div>
        <div className="kit-lose">💀 {idea.loseLine}</div>
      </div>

      <h3 className="kit-heading">
        締めのコメント誘導 <CopyButton text={idea.outroScript} />
      </h3>
      <pre className="kit-script">{idea.outroScript}</pre>

      <h3 className="kit-heading">次回予告</h3>
      <p className="kit-next">{idea.nextEpisodePrompt}</p>
    </section>
  );
}
