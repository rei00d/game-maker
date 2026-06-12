import { useMemo } from "react";
import { useAppStore } from "../store/appStore";
import { buildSampleIdeas } from "../services/sampleIdeaService";

export function SampleIdeasPanel() {
  const loadIdea = useAppStore((s) => s.loadIdea);
  const samples = useMemo(() => buildSampleIdeas(), []);

  return (
    <section className="panel">
      <h2 className="panel-title">🎁 サンプル企画 (10本)</h2>
      <p className="panel-hint">
        クリックすると企画を読み込んで、そのまま遊べます。
      </p>
      <ul className="sample-list">
        {samples.map((idea) => (
          <li key={idea.id}>
            <button className="sample-item" onClick={() => loadIdea(idea)}>
              <span className="sample-emoji">
                {idea.template === "boss-dodge" ? "👹" : "🏃"}
              </span>
              <span className="sample-title">{idea.title}</span>
              <span className="sample-comment">{idea.sourceComment}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
