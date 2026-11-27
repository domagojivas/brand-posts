export type Post = {
  caption: string;
  hashtags: string[];
  alt_text: string;
  slides: { headline: string; body: string }[];
};

export type Unit = {
  id: string;
  where: string;
  text: string;
  kind: "caption" | "headline" | "body" | "alt";
  index: number;
};

export type RuleFlag = { type: string; message: string };

export function buildUnits(post: Post): Unit[] {
  const units: Unit[] = [];
  (post.caption || "")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((text, i) =>
      units.push({ id: `c${i}`, where: `Caption, sentence ${i + 1}`, text, kind: "caption", index: i })
    );
  (post.slides || []).forEach((s, i) => {
    if (s.headline) units.push({ id: `s${i}h`, where: `Slide ${i + 1} headline`, text: s.headline, kind: "headline", index: i });
    if (s.body) units.push({ id: `s${i}b`, where: `Slide ${i + 1} text`, text: s.body, kind: "body", index: i });
  });
  if (post.alt_text) units.push({ id: "alt", where: "Alt text", text: post.alt_text, kind: "alt", index: 0 });
  return units;
}

const HEALTH = [
  /recover/i, /immun/i, /energ/i, /antioxid/i, /weight[- ]?loss/i, /fat[- ]?burn/i,
  /muscle (growth|build|repair)/i, /\bcure/i, /\bheal/i, /detox/i, /\bboost/i,
  /clinically/i, /scientifically/i, /\bproven\b/i, /\bprevent/i, /\btreat/i,
  /oporavak/i, /oporavk/i, /imunitet/i, /imunos/i, /energij/i, /antioksid/i,
  /mršav/i, /detoks/i, /dokazan/i, /liječ/i, /rast mišića/i,
];

const norm = (s: string) => s.toLowerCase().replace(/[.,\s]/g, "");

export function ruleCheck(unit: Unit, allowedText: string, allowPrices: boolean): RuleFlag[] {
  const flags: RuleFlag[] = [];
  const t = unit.text;

  for (const re of HEALTH) {
    if (re.test(t)) {
      flags.push({ type: "health", message: `Possible health or performance claim ("${t.match(re)?.[0]}"). Not supported by the site text.` });
      break;
    }
  }

  if (!allowPrices && /(€|\beur\b|\beuro)\s?\d|\d+([.,]\d+)?\s?(€|\beur\b|\beuro)/i.test(t)) {
    flags.push({ type: "price", message: "Contains a price, but this post is not about price or sale." });
  }

  if (/\d+\s?%/.test(t)) {
    flags.push({ type: "percent", message: "Contains a percentage. No percentages are in the verified facts." });
  }

  const allowedNorm = norm(allowedText);
  const nums = t.match(/\d[\d.,]*\+?[a-zA-Z]{0,2}/g) || [];
  for (const n of nums) {
    const core = norm(n).replace(/\+$/, "");
    if (core.length >= 2 && !allowedNorm.includes(core)) {
      flags.push({ type: "number", message: `The number "${n}" does not appear in the verified facts or product data.` });
    }
  }
  return flags;
}