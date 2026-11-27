export const FOCUSES = [
  "Health and education",
  "Price / sale / offer",
  "New product",
  "Engagement (comments, saves)",
];

export type Brief = {
  provider: string;
  language: string;
  apiKey: string;
  brand: string;
  website: string;
  handle: string;
  colors: string;
  focus: string;
  extra: string;
};

export const emptyBrief: Brief = {
  provider: "gemini",
  language: "English",
  apiKey: "",
  brand: "",
  website: "",
  handle: "",
  colors: "",
  focus: FOCUSES[0],
  extra: "",
};

export type Idea = {
  id: string;
  title: string;
  goal: string;
  format: "single_image" | "carousel";
  concept: string;
  rationale: string;
  slides: string[];
  product: string;
  facts_used: string[];
};

export type Slide = { headline: string; body: string };
export type Post = { caption: string; hashtags: string[]; alt_text: string; slides: Slide[] };

export type Design = {
  logo: string;
  product: Record<string, string>;
  bg: string;
  fg: string;
  accent: string;
};

export const emptyDesign: Design = {
  logo: "",
  product: {},
  bg: "#111111",
  fg: "#FFFFFF",
  accent: "#F26A21",
};

// Only inputs that change what the AI analysis would return.
export const analysisSignature = (b: Brief) =>
  JSON.stringify([b.brand.trim(), b.website.trim(), b.focus, b.extra.trim(), b.language]);

export const uid = () => Math.random().toString(36).slice(2, 10);