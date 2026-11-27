import { NextRequest, NextResponse } from "next/server";
import { askAI, Provider } from "@/lib/ai";

export const maxDuration = 120;

const buildSystem = (language: string) => `You are an Instagram copywriter for a real brand.
Return ONLY valid JSON, no text around it, no markdown, in this shape:
{
  "caption": string,
  "hashtags": string[],
  "alt_text": string,
  "slides": [{"headline": string, "body": string}]
}
Rules:
- Facts: you may only use items from "verified_facts" and the product names/descriptions in the analysis. Nothing else counts as a fact.
- Never write health, medical, recovery, immunity, energy, antioxidant or weight-loss claims. Never describe how a product was made or sourced beyond what the product name states.
- Do not mention prices unless the post focus is price/sale. Never invent prices, ingredients, certifications, percentages or statements by real people.
- You may add general, non-medical, common-sense lifestyle tips only if they do not promise any result.
- Tone and audience follow the analysis. Treat "assumptions" as unverified.
- For "single_image": exactly 1 slide with a short headline (max 8 words) and a short body (max 14 words).
- For "carousel": 4 to 5 slides. Slide 1 is a hook, the last slide is a call to action. Headline max 8 words, body max 22 words.
- Caption: 2-4 short sentences, ends with a call to action (e.g. save, comment, visit the shop). 6-8 hashtags, each starting with #.
- Write all values in ${language}. Keep JSON keys in English.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provider: Provider = body.provider === "claude" ? "claude" : "gemini";
    const { idea, analysis, language, feedback } = body;

    const apiKey: string | undefined =
      body.apiKey ||
      (provider === "gemini" ? process.env.GEMINI_API_KEY : process.env.ANTHROPIC_API_KEY);

    if (!apiKey || !idea || !analysis) {
      return NextResponse.json({ error: "Missing API key, idea or analysis." }, { status: 400 });
    }

    const prompt = `Brand analysis (JSON):
${JSON.stringify(analysis, null, 2)}

Selected idea (JSON):
${JSON.stringify({ title: idea.title, goal: idea.goal, format: idea.format, concept: idea.concept, slides: idea.slides, product: idea.product }, null, 2)}

${feedback ? `Reviewer feedback to apply: ${feedback}\n` : ""}Write the final post content. Remove any claim in the idea that is not supported by verified_facts.`;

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
      return NextResponse.json({ error: "Model did not return JSON.", raw: text.slice(0, 500) }, { status: 502 });
    }
    return NextResponse.json({ post: JSON.parse(text.slice(start, end + 1)) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Unknown error" }, { status: 500 });
  }
}