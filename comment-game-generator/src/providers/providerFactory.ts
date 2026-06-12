import type { AIProvider } from "./AIProvider";
import { readEnv } from "./AIProvider";
import { LocalRuleProvider } from "./LocalRuleProvider";
import { MockAIProvider } from "./MockAIProvider";
import { OpenAIProvider } from "./OpenAIProvider";
import { ClaudeProvider } from "./ClaudeProvider";
import { GeminiProvider } from "./GeminiProvider";
import { OpenRouterProvider } from "./OpenRouterProvider";

const factories: Record<string, () => AIProvider> = {
  local: () => new LocalRuleProvider(),
  mock: () => new MockAIProvider(),
  openai: () => new OpenAIProvider(),
  claude: () => new ClaudeProvider(),
  gemini: () => new GeminiProvider(),
  openrouter: () => new OpenRouterProvider(),
};

/** AI_PROVIDER 環境変数から有効なProvider名を返す。不正値はlocal。 */
export function getConfiguredProviderName(): string {
  const name = (readEnv("AI_PROVIDER") ?? "local").toLowerCase();
  return name in factories ? name : "local";
}

export function createProvider(name?: string): AIProvider {
  const key = (name ?? getConfiguredProviderName()).toLowerCase();
  const factory = factories[key] ?? factories.local;
  return factory();
}
