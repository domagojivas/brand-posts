import { NextRequest, NextResponse } from "next/server";
import { askAI, Provider } from "@/lib/ai";
import { buildUnits, ruleCheck } from "@/lib/rules";

export const maxDuration = 120;

const buildSystem = (language: string) => `You are a strict fact-checker for Instagram posts of a real brand.
You get a list of numbered statements and the ONLY allowed sources: verified_facts and product names/descriptions.
Return ONLY valid JSON, no markdown, in this shape:
{"results":[{"id": string, "status": "supported" | "generic" | "unsupported", "evidence": string, "fix": string}]}
Definitions:
- "supported": the statement is directly backed by an allowed source. "evidence" quotes or names that source.
- "generic": a call to action, greeting or harmless wording that makes no factual claim about the brand or products.
- "unsupported": it states or implies a fact, benefit, usage instruction, ingredient, origin, health effect or result that no allowed source backs.
Rules:
- Be strict. Usage instructions, health or performance benefits, and how a product is made or sourced are "unsupported" unless a source says so.
- For "unsupported", "fix" is a rewritten version of the same statement, same language and similar length, that keeps only supported or generic content. Otherwise "fix" is "".
- Every id from the input must appear exactly once.
- Write "evidence" and "fix" in ${language}. Keep JSON keys in English.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provider: Provider = body.provider === "claude" ? "claude" : "gemini";
    const { post, analysis, language, allowPrices } = body;

    const apiKey: string | undefined =
      body.apiKey ||
      (provider === "gemini" ? process.env.GEMINI_API_KEY : process.env.ANTHROPIC_API_KEY);

    if (!apiKey || !post || !analysis) {
      return NextResponse.json({ error: "Missing API key, post or analysis." }, { status: 400 });
    }

    const units = buildUnits(post);
    const allowed = {
      verified_facts: analysis.verified_facts ?? [],
      products: (analysis.products ?? []).map((p: any) => ({ name: p.name, description: p.description })),
    };
    const allowedText = JSON.stringify(allowed);

    const prompt = `Allowed sources (JSON):
${JSON.stringify(allowed, null, 2)}

Statements to check:
${units.map((u) => `${u.id}: ${u.text}`).join("\n")}`;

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
    const parsed = JSON.parse(text.slice(start, end + 1));
    const byId = new Map<string, any>((parsed.results ?? []).map((r: any) => [r.id, r]));

    const items = units.map((u) => {
      const ai = byId.get(u.id);
      const rules = ruleCheck(u, allowedText, !!allowPrices);
      const aiStatus = ai?.status ?? "unchecked";
      const flagged = rules.length > 0 || aiStatus === "unsupported" || aiStatus === "unchecked";
      return {
        ...u,
        status: aiStatus,
        evidence: ai?.evidence ?? "",
        fix: ai?.fix ?? "",
        rules,
        flagged,
      };
    });

    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Unknown error" }, { status: 500 });
  }
}