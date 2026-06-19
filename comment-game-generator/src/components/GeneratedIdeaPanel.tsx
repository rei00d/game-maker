import { useAppStore } from "../store/appStore";
import { getTemplateDefinition } from "../game/templateRegistry";
import { getModifiers } from "../utils/modifiers";

const DIFFICULTY_LABEL: Record<string, string> = {
  easy: "easy（やさしい）",
  normal: "normal（ふつう）",
  chaos: "chaos（地獄）",
};

export function GeneratedIdeaPanel() {
  const idea = useAppStore((s) => s.currentIdea);

  if (!idea) {
    return (
      <section className="panel">
        <h2 className="panel-title">📋 生成された企画</h2>
        <p className="panel-empty">
          コメントを入力してGenerateすると、ここにゲーム企画が表示されます。
        </p>
      </section>
    );
  }

  const template = getTemplateDefinition(idea.template);
  const modifiers = getModifiers(idea.modifiers);

  const rows: [string, string][] = [
    ["元コメント", idea.sourceComment],
    ["使用テンプレート", `${template.name} (${idea.template})`],
    ["ジャンル", idea.genre],
    ["一言コンセプト", idea.concept],
    ["プレイヤーの目的", idea.playerGoal],
    ["敵 / 障害物", idea.enemy],
    ["集めるアイテム / 武器", idea.item],
    ["勝利条件", idea.winCondition],
    ["敗北条件", idea.loseCondition],
    ["特殊ルール", idea.specialRule],
    ["難易度", DIFFICULTY_LABEL[idea.difficulty] ?? idea.difficulty],
    ["動画向けオチ", idea.videoHook],
    ["見どころ", idea.highlightMoment],
    ["生成元", idea.generatedBy],
  ];

  return (
    <section className="panel">
      <h2 className="panel-title">📋 生成された企画</h2>
      <div className="idea-title">{idea.title}</div>
      {modifiers.length > 0 && (
        <div className="mod-chips" aria-label="特殊ルール">
          {modifiers.map((m) => (
            <span className="mod-chip" key={m.id} title={m.description}>
              {m.emoji} {m.label}
            </span>
          ))}
        </div>
      )}
      <dl className="idea-grid">
        {rows.map(([label, value]) => (
          <div className="idea-row" key={label}>
            <dt>{label}</dt>
            <dd>{value || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
