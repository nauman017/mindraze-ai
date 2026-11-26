import { ApiError } from "./database";

type Content = string | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } })[];
export type ProviderMessage = { role: "system" | "user" | "assistant"; content: Content };

export function modelFor(purpose: "tutor" | "vision") {
  const model = purpose === "vision" ? process.env.MINDRAZE_AI_VISION_MODEL : process.env.MINDRAZE_AI_TUTOR_MODEL;
  if (!process.env.MINDRAZE_AI_API_KEY || !model) throw new ApiError(503, purpose === "vision" ? "Image transcription is unavailable until a vision model is configured." : "The AI tutor is unavailable until a model is configured.");
  return model;
}

export async function complete(model: string, messages: ProviderMessage[], maxTokens: number) {
  const base = (process.env.MINDRAZE_AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const tokenParameter = process.env.MINDRAZE_AI_TOKEN_PARAMETER === "max_tokens" ? "max_tokens" : "max_completion_tokens";
  const configuredTimeout = Number(process.env.MINDRAZE_AI_TIMEOUT_MS);
  const timeout = Number.isInteger(configuredTimeout) && configuredTimeout >= 1000 && configuredTimeout <= 45000
    ? configuredTimeout
    : 18000;
  let response: Response;
  try {
    response = await fetch(base + "/chat/completions", {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(timeout),
      headers: { Authorization: "Bearer " + process.env.MINDRAZE_AI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, [tokenParameter]: maxTokens }),
    });
  } catch { throw new ApiError(503, "The AI provider timed out or could not be reached."); }
  if (!response.ok) throw new ApiError(503, "The AI provider could not complete this request.");
  const json = await response.json().catch(() => null) as { choices?: { finish_reason?: string; message?: { content?: string } }[] } | null;
  const choice = json?.choices?.[0];
  const text = choice?.message?.content;
  if (typeof text !== "string" || !text.trim() || choice?.finish_reason === "length") throw new ApiError(502, "The AI provider returned an incomplete response.");
  return text.trim().replaceAll("\u0000", "");
}
