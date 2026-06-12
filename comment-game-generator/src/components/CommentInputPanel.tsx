import { useAppStore } from "../store/appStore";
import { SAMPLE_SEEDS } from "../services/sampleIdeaService";

export function CommentInputPanel() {
  const comment = useAppStore((s) => s.comment);
  const setComment = useAppStore((s) => s.setComment);
  const difficulty = useAppStore((s) => s.difficulty);
  const setDifficulty = useAppStore((s) => s.setDifficulty);
  const duration = useAppStore((s) => s.duration);
  const setDuration = useAppStore((s) => s.setDuration);
  const generating = useAppStore((s) => s.generating);
  const generate = useAppStore((s) => s.generate);

  return (
    <section className="panel">
      <h2 className="panel-title">💬 視聴者コメント</h2>
      <textarea
        className="comment-input"
        placeholder="例: カニから逃げながらラーメンを集めるゲーム"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
      />
      <div className="form-row">
        <label className="form-label">
          動画尺
          <select
            value={duration}
            onChange={(e) => setDuration(e.target.value as "shorts" | "long")}
          >
            <option value="shorts">Shorts (短め)</option>
            <option value="long">通常動画 (長め)</option>
          </select>
        </label>
        <label className="form-label">
          難易度
          <select
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as "easy" | "normal" | "chaos")
            }
          >
            <option value="easy">easy</option>
            <option value="normal">normal</option>
            <option value="chaos">chaos</option>
          </select>
        </label>
      </div>
      <button
        className="btn btn-primary btn-big generate-btn"
        onClick={() => void generate()}
        disabled={generating}
      >
        {generating ? "生成中…" : "⚡ Generate"}
      </button>
      <div className="sample-chips">
        {SAMPLE_SEEDS.slice(0, 6).map((s) => (
          <button
            key={s.comment}
            className="chip"
            onClick={() => setComment(s.comment)}
            title={s.comment}
          >
            {s.label}
          </button>
        ))}
      </div>
    </section>
  );
}
