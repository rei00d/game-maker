import type { GenerateGameIdeaInput } from "../providers/AIProvider";
import type { GameIdea } from "../types/gameIdea";
import { createProvider, getConfiguredProviderName } from "../providers/providerFactory";
import { localRuleProvider } from "../providers/LocalRuleProvider";

export interface GenerationOutcome {
  idea: GameIdea;
  /** 実際に使われたProvider名 */
  providerName: string;
  /** 設定されたProviderが失敗してlocalに切り替わったか */
  fallbackUsed: boolean;
}

/**
 * Generateボタンの本体。
 * 設定されたProviderでGameIdea JSONを生成し、
 * 失敗したら必ずLocalRuleProviderにフォールバックする。
 * この関数はrejectしない（常にGameIdeaを返す）。
 */
export async function generateGameIdea(
  input: GenerateGameIdeaInput
): Promise<GenerationOutcome> {
  const configured = getConfiguredProviderName();
  const provider = createProvider(configured);

  try {
    const idea = await provider.generateGameIdea(input);
    return { idea, providerName: provider.name, fallbackUsed: false };
  } catch (err) {
    console.warn(
      `[CommentGameGenerator] Provider "${provider.name}" が失敗したため LocalRuleProvider にフォールバックします:`,
      err
    );
    const idea = localRuleProvider.generateSync(input);
    return {
      idea,
      providerName: "local",
      fallbackUsed: provider.name !== "local",
    };
  }
}
