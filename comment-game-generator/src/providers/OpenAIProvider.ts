import type { AIProvider, GenerateGameIdeaInput } from "./AIProvider";
import { buildIdeaPrompt, extractJsonBlock, readEnv } from "./AIProvider";
import type { GameIdea } from "../types/gameIdea";
import { mergeIdeaWithBase } from "../schemas/gameIdeaSchema";
import { localRuleProvider } from "./LocalRuleProvider";

/**
 * OpenAI Chat Completions API adapter。
 * OPENAI_API_KEY がない場合はthrowし、上位レイヤーがLocalRuleProviderにフォールバックする。
 */
export class OpenAIProvider implements AIProvider {
  name = "openai";

  async generateGameIdea(input: GenerateGameIdeaInput): Promise<GameIdea> {
    const apiKey = readEnv("OPENAI_API_KEY");
    if (!apiKey) throw new Error("OPENAI_API_KEY が設定されていません");
    const model = readEnv("OPENAI_MODEL") ?? "gpt-4o-mini";

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.9,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: buildIdeaPrompt(input) }],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API error: ${res.status}`);

    const data = await res.json();
    const text: string = data?.choices?.[0]?.message?.content ?? "";
    const raw = extractJsonBlock(text);

    const base = localRuleProvider.generateSync(input);
    return mergeIdeaWithBase(raw, base, "openai");
  }
}
