import type { AIProvider, GenerateGameIdeaInput } from "./AIProvider";
import { buildIdeaPrompt, extractJsonBlock, readEnv } from "./AIProvider";
import type { GameIdea } from "../types/gameIdea";
import { mergeIdeaWithBase } from "../schemas/gameIdeaSchema";
import { localRuleProvider } from "./LocalRuleProvider";

/**
 * Google Gemini generateContent API adapter。
 * GEMINI_API_KEY がない場合はthrowし、上位レイヤーがLocalRuleProviderにフォールバックする。
 */
export class GeminiProvider implements AIProvider {
  name = "gemini";

  async generateGameIdea(input: GenerateGameIdeaInput): Promise<GameIdea> {
    const apiKey = readEnv("GEMINI_API_KEY");
    if (!apiKey) throw new Error("GEMINI_API_KEY が設定されていません");
    const model = readEnv("GEMINI_MODEL") ?? "gemini-2.0-flash";

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: buildIdeaPrompt(input) }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);

    const data = await res.json();
    const text: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const raw = extractJsonBlock(text);

    const base = localRuleProvider.generateSync(input);
    return mergeIdeaWithBase(raw, base, "gemini");
  }
}
