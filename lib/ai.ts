import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";

export type Provider = "gemini" | "claude";

const isRetryable = (e: any) => {
  const msg = String(e?.message ?? e);
  return (
    msg.includes("503") ||
    msg.includes("UNAVAILABLE") ||
    msg.includes("overloaded")
  );
};

const shouldTryNextModel = (e: any) => {
  const msg = String(e?.message ?? e);
  return (
    isRetryable(e) ||
    msg.includes("404") ||
    msg.includes("NOT_FOUND") ||
    msg.includes("429") ||
    msg.toLowerCase().includes("rate limit") ||
    msg.includes("RESOURCE_EXHAUSTED")
  );
};

async function withRetry<T>(fn: () => Promise<T>, tries = 2): Promise<T> {
  let lastErr: any;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e: any) {
      lastErr = e;
      if (!isRetryable(e) || i === tries - 1) throw e;
      await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
    }
  }
  throw lastErr;
}

export async function askAI(opts: {
  provider: Provider;
  apiKey: string;
  system: string;
  prompt: string;
  useSearch?: boolean;
}): Promise<string> {
  if (opts.provider === "gemini") {
    const ai = new GoogleGenAI({ apiKey: opts.apiKey });
    const searchOn = opts.useSearch ?? process.env.GEMINI_SEARCH === "true";
    const models = (
      process.env.GEMINI_MODELS ||
      process.env.GEMINI_MODEL ||
      "gemini-3.8-flash"
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    let lastErr: any;
    for (const model of models) {
      try {
        const r = await withRetry(() =>
          ai.models.generateContent({
            model,
            contents: opts.prompt,
            config: {
              systemInstruction: opts.system,
              ...(searchOn ? { tools: [{ googleSearch: {} }] } : {}),
            },
          })
        );
        console.log(`[askAI] answered by ${model}`);
        return r.text ?? "";
      } catch (e: any) {
        lastErr = e;
        console.log(`[askAI] ${model} failed, trying next if any`);
        if (!shouldTryNextModel(e)) throw e;
      }
    }
    throw lastErr;
  }

  const client = new Anthropic({ apiKey: opts.apiKey });
  const r = await withRetry(() =>
    client.messages.create({
      model: process.env.CLAUDE_MODEL || "claude-sonnet-5-5",
      max_tokens: 4000,
      system: opts.system,
      tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 6 }],
      messages: [{ role: "user", content: opts.prompt }],
    })
  );
  return r.content.map((b) => (b.type === "text" ? b.text : "")).join("");
}