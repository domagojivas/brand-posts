# Brand Post Studio

A tool that turns a brand name and website into three finished Instagram posts (PNG images plus captions).
It runs in five phases, and every phase can be saved and resumed.

Demo brand: GymBeam Hrvatska (@gymbeamhr), https://gymbeam.hr

## Quick start

Requirements: Node.js LTS, npm, and one AI API key (Gemini free key or Claude).

```
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local
npm run dev
```

Open http://localhost:3000. Put your key in `.env.local`, or paste it into the form (it is never saved to the project file).

`.env.local` settings:

| Variable | Meaning |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio key |
| `ANTHROPIC_API_KEY` | Claude key (optional) |
| `GEMINI_MODELS` | Comma separated model chain. If one is busy or out of quota, the next is tried |
| `GEMINI_SEARCH` | `true` or `false`, Google Search grounding (off by default, free tier may not include it) |
| `CLAUDE_MODEL` | Claude model name |

Model names change often. List the ones available to your key in Google AI Studio and update `GEMINI_MODELS`.

## Phases

| # | Phase | Input | What it does | Output |
|---|---|---|---|---|
| 1 | Brief | Brand, website URL, Instagram handle, focus, language, colors | Collects the inputs | Brief (in project JSON) |
| 2 | Analysis (`/api/analyze`) | Brief, text of the website (fetched by code) | AI extracts tone, audience, products, verified facts with source URL, and assumptions | `analysis` |
| 3 | Ideas (`/api/ideas`) | Analysis, focus | AI proposes 6 ideas. You select 3, or regenerate one or all (old ideas are sent back so they are not repeated) | `ideas`, `selected` |
| 4 | Create (`/api/create`) | Selected ideas, analysis, optional feedback | AI writes captions, hashtags and slide text, using only verified facts. Slides are rendered with the real logo and product photos | `posts`, PNGs |
| 5 | Check (`/api/check`) | Posts, analysis | Rules in code (health words, prices, percentages, unknown numbers) plus an AI fact check with suggested fixes. You decide | Final posts |

Use **Download project** after every phase and **Load project** to resume.

## Design decisions

- The AI never draws the logo or the product. The slides are HTML/CSS templates with the real logo and photos, so they stay exact.
- Facts only come from the fetched website text. Anything else is labelled an assumption.
- The AI check is advisory. A human reviews the final text.
- AI calls go through one file (`lib/ai.ts`), so the provider can be changed in one place.

## What can vary between runs

Wording, ideas and the order of the ideas. The format, brand identity and fact rules stay the same.

## Human steps required

1. Provide the brand, website and handle.
2. Select 3 ideas.
3. Add logo and product photos (use "Find images" or upload).
4. Pick colors (sampled from the brand site).
5. Read and edit the text, run Check facts, and download.

## Limitations

- Instagram is not read automatically. Brand style comes from the website and from what you enter.
- Prices and offers are read at one moment and must be re-checked before real posting.
- The image finder only sees images in the page HTML.
- Free AI tiers have small quotas and can be busy.
- If you edit text after Check facts, run it again.

## Time spent

[active work: X hours, waiting for generation: Y