import { setTimeout as pause } from "node:timers/promises";
import { ApiError } from "./database";

type Content = string | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } })[];
export type ProviderMessage = { role: "system" | "user" | "assistant"; content: Content };

export function modelFor(purpose: "tutor" | "vision") {
  const model = purpose === "vision" ? process.env.MINDRAZE_AI_VISION_MODEL : process.env.MINDRAZE_AI_TUTOR_MODEL;
  if (!process.env.MINDRAZE_AI_API_KEY || !model) throw new ApiError(503, purpose === "vision" ? "Image transcription is unavailable until a vision model is configured." : "The AI tutor is unavailable until a model is configured.");
  return model;
}

export async function complete(model: string, messages: ProviderMessage[], maxTokens: number, requestedTimeout?: number) {
  const base = (process.env.MINDRAZE_AI_BASE_URL || "https://api.openai.com/v1").trim().replace(/\/+$/, "");
  let endpoint: URL;
  try { endpoint = new URL(base + "/chat/completions"); }
  catch { throw new ApiError(503, "The AI provider endpoint is invalid. Check the server configuration."); }
  const tokenParameter = process.env.MINDRAZE_AI_TOKEN_PARAMETER === "max_tokens" ? "max_tokens" : "max_completion_tokens";
  const configuredTimeout = Number(process.env.MINDRAZE_AI_TIMEOUT_MS);
  const timeout = Math.min(120000, Math.max(1000,
    requestedTimeout ?? (Number.isInteger(configuredTimeout) && configuredTimeout >= 1000 ? configuredTimeout : 65000)));
  const fastGemma = endpoint.hostname === "api.cloudflare.com" && model.startsWith("@cf/google/gemma-4-")
    && process.env.MINDRAZE_CLOUDFLARE_GEMMA_THINKING !== "true";
  const body = JSON.stringify({ model, messages, [tokenParameter]: maxTokens,
    ...(fastGemma ? { chat_template_kwargs: { enable_thinking: false } } : {}) });
  const signal = AbortSignal.timeout(timeout);
  const started = performance.now();
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(endpoint.toString(), {
        method: "POST", cache: "no-store", signal,
        headers: { Authorization: "Bearer " + process.env.MINDRAZE_AI_API_KEY, "Content-Type": "application/json" },
        body,
      });
      if ([502, 503, 504].includes(response.status) && attempt === 0 && performance.now() - started < timeout - 1500) {
        await response.body?.cancel().catch(() => {});
        await pause(400, undefined, { signal });
        continue;
      }
      if (response.status === 429) throw new ApiError(503, "The AI provider is busy or its usage limit has been reached. Try again later.");
      if (response.status === 401 || response.status === 403) throw new ApiError(503, "The AI provider rejected its server credentials or model access. Contact the service administrator.");
      if (!response.ok) throw new ApiError(503, "The AI provider could not complete this request. Please try again.");
      const json = await response.json().catch((error: unknown) => {
        if (error instanceof SyntaxError) return null;
        throw error;
      }) as { choices?: { finish_reason?: string; message?: { content?: string } }[] } | null;
      const choice = json?.choices?.[0];
      const text = choice?.message?.content;
      if (typeof text !== "string" || !text.trim() || choice?.finish_reason === "length") throw new ApiError(502, "The AI provider returned an incomplete response.");
      return text.trim().replaceAll("\u0000", "");
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const timedOut = signal.aborted || (error instanceof Error && error.name === "TimeoutError");
      const cause = error instanceof Error ? error.cause as { code?: string } | undefined : undefined;
      if (!timedOut && attempt === 0 && cause?.code && ["EAI_AGAIN", "ECONNRESET", "ETIMEDOUT", "UND_ERR_SOCKET", "UND_ERR_CONNECT_TIMEOUT"].includes(cause.code)
        && performance.now() - started < timeout - 1500) continue;
      console.warn("AI provider transport failure", { host: endpoint.hostname, code: cause?.code, timedOut, elapsedMs: Math.round(performance.now() - started) });
      throw timedOut
        ? new ApiError(504, "The AI provider took too long to respond. Try again in a moment.")
        : new ApiError(503, "The server could not connect to the AI provider. Try again in a moment.");
    }
  }
}
