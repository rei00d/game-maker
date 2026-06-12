import type { AIProvider, GenerateGameIdeaInput } from "./AIProvider";
import { buildIdeaPrompt, extractJsonBlock, readEnv } from "./AIProvider";
import type { GameIdea } from "../types/gameIdea";
import { mergeIdeaWithBase } from "../schemas/gameIdeaSchema";
import { localRuleProvider } from "./LocalRuleProvider";

/**
 * OpenRouter adapter。OPENROUTER_MODEL を切り替えるだけで
 * 多数のモデルを試せる、複数モデル運用の本命Provider。
 * OPENROUTER_API_KEY がない場合はthrowし、上位レイヤーがLocalRuleProviderにフォールバックする。
 */
export class OpenRouterProvider implements AIProvider {
  name = "openrouter";

  async generateGameIdea(input: GenerateGameIdeaInput): Promise<GameIdea> {
    const apiKey = readEnv("OPENROUTER_API_KEY");
    if (!apiKey) throw new Error("OPENROUTER_API_KEY が設定されていません");
    const model = readEnv("OPENROUTER_MODEL") ?? "openrouter/auto";

    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Title": "Comment Game Generator",
      },
      body: JSON.stringify({
        model,
        temperature: 0.9,
        messages: [{ role: "user", content: buildIdeaPrompt(input) }],
      }),
    });
    if (!res.ok) throw new Error(`OpenRouter API error: ${res.status}`);

    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    const raw = extractJsonBlock(text);

    const base = localRuleProvider.generateSync(input);
    return mergeIdeaWithBase(raw, base, "openrouter");
  }
}
