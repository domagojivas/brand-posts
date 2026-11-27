"use client";

import { Dispatch, SetStateAction } from "react";
import { Brief, Design, FOCUSES } from "@/lib/types";
import { field } from "./ui";

function Label({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-zinc-800">{text}</span>
      {children}
      {hint && <span className="block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

export default function StepBrief({
  brief, onChange, analysis, changed, design, setDesign,
}: {
  brief: Brief;
  onChange: (p: Partial<Brief>) => void;
  analysis: any;
  changed: boolean;
  design: Design;
  setDesign: Dispatch<SetStateAction<Design>>;
}) {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900">Tell us about the brand</h2>
        <p className="text-sm text-zinc-500">
          The more you provide, the better the analysis. The website is the only source of facts.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Label text="Brand name">
          <input className={field} placeholder="e.g. GymBeam Hrvatska" value={brief.brand}
            onChange={(e) => onChange({ brand: e.target.value })} />
        </Label>
        <Label text="Website URL" hint="Homepage or a product page. Facts and prices are read from here.">
          <input className={field} placeholder="https://gymbeam.hr" value={brief.website}
            onChange={(e) => onChange({ website: e.target.value })} />
        </Label>
        <Label text="Instagram handle">
          <input className={field} placeholder="@gymbeamhr" value={brief.handle}
            onChange={(e) => onChange({ handle: e.target.value })} />
        </Label>
        <Label text="Brand colors" hint="Used for the post design. Change them any time.">
        <div className="flex items-center gap-4 text-sm text-zinc-800">
            {(["bg", "fg", "accent"] as const).map((k) => (
            <label key={k} className="flex items-center gap-2">
                {k === "bg" ? "Background" : k === "fg" ? "Text" : "Accent"}
                <input type="color" value={design[k]} className="h-8 w-10 cursor-pointer"
                onChange={(e) => setDesign((d) => ({ ...d, [k]: e.target.value }))} />
            </label>
            ))}
        </div>
        </Label>
        <Label text="Post focus" hint="Pick a suggestion or type your own, e.g. Black Friday offer.">
        <input className={field} value={brief.focus} onChange={(e) => onChange({ focus: e.target.value })} />
        <div className="flex flex-wrap gap-2 pt-1">
            {FOCUSES.map((f) => (
            <button type="button" key={f} onClick={() => onChange({ focus: f })}
                className={`rounded-full border px-3 py-1 text-xs ${
                brief.focus === f ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
                }`}>{f}</button>
            ))}
        </div>
        </Label>
        <Label text="Output language">
          <select className={field} value={brief.language} onChange={(e) => onChange({ language: e.target.value })}>
            <option value="English">English</option>
            <option value="Croatian">Croatian (Hrvatski)</option>
          </select>
        </Label>
      </div>

      <Label text="Extra instructions (optional)">
        <textarea className={field} rows={3} placeholder="e.g. playful tone, avoid mentioning competitors"
          value={brief.extra} onChange={(e) => onChange({ extra: e.target.value })} />
      </Label>

      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
        <p className="mb-3 text-sm font-semibold text-zinc-800">AI settings</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Label text="Provider">
            <select className={field} value={brief.provider} onChange={(e) => onChange({ provider: e.target.value })}>
              <option value="gemini">Gemini (free key)</option>
              <option value="claude">Claude</option>
            </select>
          </Label>
          <Label text="API key" hint="Optional if set in .env.local. Never saved to the project file.">
            <input className={field} type="password" placeholder="paste key" value={brief.apiKey}
              onChange={(e) => onChange({ apiKey: e.target.value })} />
          </Label>
        </div>
      </div>

      {analysis && (
        <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-zinc-900">Analysis ready: {analysis.brand}</p>
            {changed && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                Briefing changed since this analysis
              </span>
            )}
          </div>
          <div className="grid gap-2 text-sm text-zinc-800 md:grid-cols-2">
            <p><b>Instagram:</b> {analysis.instagram_handle || "not provided"}</p>
            <p><b>Colors:</b> {(analysis.colors || []).join(", ") || "not provided"}</p>
            <p className="md:col-span-2"><b>Tone:</b> {analysis.tone_of_voice}</p>
            <p className="md:col-span-2"><b>Audience:</b> {analysis.audience}</p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Verified facts ({(analysis.verified_facts || []).length})
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-800">
              {(analysis.verified_facts || []).map((f: any, i: number) => <li key={i}>{f.fact}</li>)}
            </ul>
          </div>
          <details className="text-xs text-zinc-600">
            <summary className="cursor-pointer">Assumptions (unverified) and raw JSON</summary>
            <ul className="mt-2 list-disc pl-5">
              {(analysis.assumptions || []).map((a: string, i: number) => <li key={i}>{a}</li>)}
            </ul>
            <pre className="mt-2 whitespace-pre-wrap rounded bg-white p-3">{JSON.stringify(analysis, null, 2)}</pre>
          </details>
        </div>
      )}
    </div>
  );
}