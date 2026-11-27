import { NextRequest, NextResponse } from "next/server";
import { askAI, Provider } from "@/lib/ai";

export const maxDuration = 120;

const buildSystem = (language: string) => `You are a social media strategist creating Instagram post ideas for a real brand.
Return ONLY valid JSON, with no text around it and no markdown, in this shape:
{
  "ideas": [
    {
      "title": string,
      "goal": string,
      "format": "single_image" | "carousel",
      "concept": string,
      "rationale": string,
      "slides": string[],
      "product": string,
      "facts_used": string[]
    }
  ]
}
Rules:
- Allowed formats are only "single_image" and "carousel". For "single_image", "slides" is an empty array. For "carousel", "slides" has 4-6 short slide descriptions.
- "product" must be the exact name of one product from the provided analysis, or "" if none is featured.
- "facts_used" may only quote facts from "verified_facts" or product descriptions in the analysis. Never invent prices, product properties, health claims or statements by real people.
- Do not put prices in ideas unless the post focus is about price, sale or offer. If you do, add "(verify current price)" to the concept.
- Avoid medical or health-cure claims. Educational content must stay general and non-medical.
- Match the brand's tone, audience and visual style from the analysis. Treat items under "assumptions" as unverified.
- Ideas must differ from each other in goal and format. Never repeat or closely paraphrase the ideas listed under "Already generated".
- Write all values in ${language}. Keep JSON keys in English.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provider: Provider = body.provider === "claude" ? "claude" : "gemini";
    const { analysis, focus, language, existing, count } = body;

    const apiKey: string | undefined =
      body.apiKey ||
      (provider === "gemini"
        ? process.env.GEMINI_API_KEY
        : process.env.ANTHROPIC_API_KEY);

    if (!apiKey || !analysis) {
      return NextResponse.json(
        { error: "Missing API key (form or .env.local) or analysis." },
        { status: 400 }
      );
    }

    const n = Math.min(Math.max(Number(count) || 6, 1), 8);
    const already =
      Array.isArray(existing) && existing.length
        ? existing.map((i: any) => `- ${i.title} (${i.format}, ${i.goal})`).join("\n")
        : "none";

    const prompt = `Brand analysis (JSON):
${JSON.stringify(analysis, null, 2)}

Post focus: ${focus || "not provided"}

Already generated (do not repeat):
${already}

Generate exactly ${n} new post idea(s).`;

    const raw = await askAI({
      provider,
      apiKey,
      system: buildSystem(language || "English"),
      prompt,
    });

    const text = raw.replace(/```json|```/g, "").trim();
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) {
      return NextResponse.json(
        { error: "Model did not return JSON.", raw: text.slice(0, 500) },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(text.slice(start, end + 1));
    return NextResponse.json({ ideas: parsed.ideas ?? [] });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Unknown error" },
      { status: 500 }
    );
  }
}