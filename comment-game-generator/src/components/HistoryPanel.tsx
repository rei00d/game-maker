import { useAppStore } from "../store/appStore";

export function HistoryPanel() {
  const history = useAppStore((s) => s.history);
  const currentIdea = useAppStore((s) => s.currentIdea);
  const loadIdea = useAppStore((s) => s.loadIdea);
  const deleteFromHistory = useAppStore((s) => s.deleteFromHistory);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const sorted = [...history].sort(
    (a, b) => Number(b.favorite) - Number(a.favorite)
  );

  return (
    <section className="panel">
      <h2 className="panel-title">🗂 生成履歴</h2>
      {sorted.length === 0 ? (
        <p className="panel-empty">まだ履歴がありません。</p>
      ) : (
        <ul className="history-list">
          {sorted.map((entry) => {
            const idea = entry.idea;
            const active = currentIdea?.id === idea.id;
            return (
              <li
                key={idea.id}
                className={`history-item${active ? " active" : ""}`}
              >
                <button
                  className="history-main"
                  onClick={() => loadIdea(idea)}
                  title={idea.sourceComment}
                >
                  <span className="history-title">{idea.title}</span>
                  <span className="history-meta">
                    {idea.template === "boss-dodge" ? "👹 boss" : "🏃 collect"} ·{" "}
                    {idea.difficulty} ·{" "}
                    {new Date(idea.createdAt).toLocaleDateString("ja-JP")}
                  </span>
                </button>
                <div className="history-actions">
                  <button
                    className={`btn btn-tiny ${entry.favorite ? "fav-on" : "btn-ghost"}`}
                    onClick={() => toggleFavorite(idea.id)}
                    title="お気に入り"
                  >
                    {entry.favorite ? "★" : "☆"}
                  </button>
                  <button
                    className="btn btn-tiny btn-ghost"
                    onClick={() => deleteFromHistory(idea.id)}
                    title="削除"
                  >
                    🗑
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
