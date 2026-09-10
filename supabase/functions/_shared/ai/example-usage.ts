// Example: How to use the provider abstraction in your edge function.
// Replace the existing callLLM() in ask-the-genie/index.ts with this.
//
// Usage:
//   import { getAIProvider, type Message } from "../_shared/ai/provider.ts";
//
//   // In your handler:
//   const provider = getAIProvider();  // reads AI_PROVIDER env var
//   const reply = await provider.generate(systemPrompt, messages);
//
// To switch providers, just change env var (no code change):
//   AI_PROVIDER=gemini  → uses GeminiProvider
//   AI_PROVIDER=groq    → uses GroqProvider
//   AI_PROVIDER=claude  → uses ClaudeProvider

import { getAIProvider, type Message } from "../_shared/ai/provider.ts";

export async function callLLM(systemPrompt: string, messages: Message[]): Promise<string> {
  const provider = getAIProvider();
  console.log(`callLLM: using provider=${provider.name}`);
  return provider.generate(systemPrompt, messages);
}
