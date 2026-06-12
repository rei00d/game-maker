import type { AIProvider, GenerateGameIdeaInput } from "./AIProvider";
import { buildIdeaPrompt, extractJsonBlock, readEnv } from "./AIProvider";
import type { GameIdea } from "../types/gameIdea";
import { mergeIdeaWithBase } from "../schemas/gameIdeaSchema";
import { localRuleProvider } from "./LocalRuleProvider";

/**
 * Anthropic Messages API adapter。
 * ANTHROPIC_API_KEY がない場合はthrowし、上位レイヤーがLocalRuleProviderにフォールバックする。
 */
export class ClaudeProvider implements AIProvider {
  name = "claude";

  async generateGameIdea(input: GenerateGameIdeaInput): Promise<GameIdea> {
    const apiKey = readEnv("ANTHROPIC_API_KEY");
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY が設定されていません");
    const model = readEnv("ANTHROPIC_MODEL") ?? "claude-haiku-4-5-20251001";

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        // ブラウザから直接叩く開発用途のためのヘッダー
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        messages: [{ role: "user", content: buildIdeaPrompt(input) }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic API error: ${res.status}`);

    const data = await res.json();
    const text: string = data?.content?.[0]?.text ?? "";
    const raw = extractJsonBlock(text);

    const base = localRuleProvider.generateSync(input);
    return mergeIdeaWithBase(raw, base, "claude");
  }
}
