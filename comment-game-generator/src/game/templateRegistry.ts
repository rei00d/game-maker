import type { GameTemplateDefinition } from "../types/templates";
import type { GameTemplateId } from "../types/gameIdea";
import { TEMPLATE_DEFAULT_PARAMS } from "../utils/defaults";
import { CollectAndRunGame } from "./templates/CollectAndRunGame";
import { BossDodgeGame } from "./templates/BossDodgeGame";

/**
 * テンプレートレジストリ。
 * 新しいテンプレートを追加する手順:
 *  1. types/gameIdea.ts の GameTemplateId にidを追加
 *  2. schemas/gameIdeaSchema.ts の GameTemplateIdSchema にidを追加
 *  3. utils/defaults.ts の TEMPLATE_DEFAULT_PARAMS にdefault値を追加
 *  4. game/templates/ にコンポーネントを作成（GameTemplateProps を受け取る）
 *  5. このファイルに登録する
 *  6. 必要なら utils/textExtract.ts の detectTemplate に判定ルールを追加
 */
export const templateRegistry: Record<GameTemplateId, GameTemplateDefinition> = {
  "collect-and-run": {
    id: "collect-and-run",
    name: "Collect & Run",
    description: "敵から逃げながらアイテムをすべて集めるテンプレート",
    defaultParams: TEMPLATE_DEFAULT_PARAMS["collect-and-run"],
    Component: CollectAndRunGame,
  },
  "boss-dodge": {
    id: "boss-dodge",
    name: "Boss Dodge",
    description: "大型ボスの攻撃を予兆を見て避けつつ、隙に反撃して倒すテンプレート",
    defaultParams: TEMPLATE_DEFAULT_PARAMS["boss-dodge"],
    Component: BossDodgeGame,
  },
};

export function getTemplateDefinition(id: string): GameTemplateDefinition {
  return (
    templateRegistry[id as GameTemplateId] ?? templateRegistry["collect-and-run"]
  );
}
