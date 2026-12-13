import { openai } from "@ai-sdk/openai";

// OpenAI key wins; otherwise Vercel AI Gateway (key or OIDC); otherwise null = no AI.
// OPENAI_MODEL overrides the model.
export function aiModel() {
  if (process.env.OPENAI_API_KEY) return openai(process.env.OPENAI_MODEL || "gpt-5.4-mini");
  if (process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN) return "anthropic/claude-haiku-4.5";
  return null;
}

