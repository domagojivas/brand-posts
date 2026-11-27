import { NextRequest, NextResponse } from "next/server";
import { askAI, Provider } from "@/lib/ai";
import { fetchPageText } from "@/lib/fetchPage";

export const maxDuration = 120;

const SYSTEM = `Ti si analitičar brendova za društvene mreže.
Na temelju dostavljenog sadržaja web stranice vrati ISKLJUČIVO valjan JSON, bez teksta oko njega i bez markdown oznaka, u ovom obliku:
{
  "brand": string,
  "official_website": string | null,
  "instagram_handle": string | null,
  "tone_of_voice": string,
  "audience": string,
  "visual_style": string,
  "colors": string[],
  "products": [{"name": string, "description": string, "source_url": string}],
  "verified_facts": [{"fact": string, "source_url": string}],
  "assumptions": string[],
  "unavailable_sources": string[]
}
Pravila:
- U "verified_facts" ide samo ono što piše u dostavljenom sadržaju, uz URL izvora.
- Sve što zaključuješ bez izvora ide u "assumptions".
- Nikad ne izmišljaj cijene, svojstva proizvoda ni izjave osoba. Ako nešto ne nađeš, napiši to u "unavailable_sources".
- Odgovaraj na hrvatskom.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provider: Provider = body.provider === "claude" ? "claude" : "gemini";
    const { brand, website, focus } = body;

    const apiKey: string | undefined =
      body.apiKey ||
      (provider === "gemini"
        ? process.env.GEMINI_API_KEY
        : process.env.ANTHROPIC_API_KEY);

    if (!apiKey || !brand) {
      return NextResponse.json(
        { error: "Nedostaje API ključ (forma ili .env.local) ili ime brenda." },
        { status: 400 }
      );
    }

    const pageText = website ? await fetchPageText(website) : "";

    const prompt = `Brend: ${brand}
Web stranica: ${website || "nije zadana"}
Fokus objave: ${focus || "nije zadan"}

${
  pageText
    ? `Sadržaj stranice ${website} (jedini izvor činjenica, u source_url stavi ${website}):\n"""\n${pageText}\n"""`
    : "Nema dostavljenog sadržaja stranice. Ne izmišljaj činjenice; sve što ne znaš stavi u unavailable_sources."
}

Vrati JSON analizu.`;

    const raw = await askAI({ provider, apiKey, system: SYSTEM, prompt });

    const text = raw.replace(/```json|```/g, "").trim();
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) {
      return NextResponse.json(
        { error: "Model nije vratio JSON.", raw: text.slice(0, 500) },
        { status: 502 }
      );
    }

    const analysis = JSON.parse(text.slice(start, end + 1));
    return NextResponse.json({ analysis });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message ?? "Nepoznata greška" },
      { status: 500 }
    );
  }
}
