"use client";

import { Dispatch, SetStateAction, useState } from "react";
import { Design, Idea, Post } from "@/lib/types";
import { Spinner, btnGhost, btnPrimary, field } from "./ui";

type Cand = { url: string; label: string; dataUrl: string };

const fileInput =
  "mt-1 block text-sm text-zinc-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-zinc-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-zinc-800 hover:file:bg-zinc-100";

const readFile = (f: File) =>
  new Promise<string>((res) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.readAsDataURL(f);
  });

export default function StepDesign({
  api, analysis, ideas, website, posts, setPosts, design, setDesign, onDone,
}: {
  api: (url: string, payload: any) => Promise<any>;
  analysis: any;
  ideas: Idea[];
  website: string;
  posts: Record<string, Post>;
  setPosts: Dispatch<SetStateAction<Record<string, Post>>>;
  design: Design;
  setDesign: Dispatch<SetStateAction<Design>>;
  onDone: () => void;
}) {
  const [pageUrl, setPageUrl] = useState(website || analysis?.official_website || "");
  const [cands, setCands] = useState<Cand[]>([]);
  const [target, setTarget] = useState("logo");
  const [finding, setFinding] = useState(false);
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function findAssets() {
    setFinding(true);
    setError("");
    try {
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: pageUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCands(data.candidates);
      if (!data.candidates.length) setError("No images found. Upload files manually instead.");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setFinding(false);
    }
  }

  function applyAsset(dataUrl: string) {
    if (target === "logo") setDesign((d) => ({ ...d, logo: dataUrl }));
    else setDesign((d) => ({ ...d, product: { ...d.product, [target]: dataUrl } }));
  }

  async function generateOne(idea: Idea) {
    setBusy(idea.id);
    setError("");
    try {
      const data = await api("/api/create", { idea, analysis, feedback: feedback[idea.id] });
      setPosts((p) => ({ ...p, [idea.id]: data.post }));
      return true;
    } catch (e: any) {
      setError(e.message);
      return false;
    } finally {
      setBusy("");
    }
  }

  // Generates only the posts that are missing, then moves to the Review step.
  async function generateMissing() {
    for (const idea of ideas) {
      if (posts[idea.id]) continue;
      if (!(await generateOne(idea))) return;
    }
    onDone();
  }

  const missing = ideas.filter((i) => !posts[i.id]).length;

  if (ideas.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500">
        No ideas selected. Go back to step 2 and select up to 3.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900">Design your posts</h2>
        <p className="text-sm text-zinc-500">
          Add the real logo and product photos so the brand stays exact. Colors are set in step 1.
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-5">
        <p className="font-semibold text-zinc-900">Find images online</p>
        <div className="flex gap-2">
          <input className={field} value={pageUrl} onChange={(e) => setPageUrl(e.target.value)}
            placeholder="Homepage for the logo, or a product page for product photos" />
          <button onClick={findAssets} disabled={finding || !pageUrl} className={btnPrimary}>
            {finding ? <><Spinner /> Searching</> : "Find images"}
          </button>
        </div>
        {cands.length > 0 && (
          <>
            <label className="block text-sm text-zinc-800">
              Clicked image becomes:{" "}
              <select className="rounded border border-zinc-300 bg-white p-1 text-zinc-900" value={target}
                onChange={(e) => setTarget(e.target.value)}>
                <option value="logo">Logo</option>
                {ideas.map((i, n) => <option key={i.id} value={i.id}>Product photo, post {n + 1}</option>)}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              {cands.map((c) => (
                <button key={c.url} onClick={() => applyAsset(c.dataUrl)} title={`${c.label} · ${c.url}`}
                  className="rounded border border-zinc-300 bg-white p-1 hover:ring-2 hover:ring-zinc-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.dataUrl} alt={c.label} style={{ height: 70, maxWidth: 120, objectFit: "contain" }} />
                </button>
              ))}
            </div>
          </>
        )}

        <div className="space-y-2 border-t border-zinc-200 pt-4 text-sm text-zinc-800">
          <label className="block font-medium">Or upload a logo
            <input type="file" accept="image/*" className={fileInput}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) { const d = await readFile(f); setDesign((x) => ({ ...x, logo: d })); }
              }} />
          </label>
          {design.logo && (
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={design.logo} alt="logo" style={{ height: 36 }} className="rounded bg-zinc-300 p-1" /> logo set
            </div>
          )}
        </div>
      </div>

      {ideas.map((idea, n) => (
        <div key={idea.id} className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-zinc-900">Post {n + 1}: {idea.title}</h3>
              <p className="text-sm text-zinc-500">
                {idea.format === "carousel" ? "Carousel" : "Single image"} · Goal: {idea.goal}
              </p>
            </div>
            {posts[idea.id] && (
              <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
                Text generated ✓
              </span>
            )}
          </div>

          <label className="block text-sm text-zinc-800">Product photo for this post (optional)
            <input type="file" accept="image/*" className={fileInput}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) { const d = await readFile(f); setDesign((x) => ({ ...x, product: { ...x.product, [idea.id]: d } })); }
              }} />
          </label>
          {design.product[idea.id] && <p className="text-xs text-emerald-700">Product photo set ✓</p>}

          <div className="flex gap-2">
            <input className={field} placeholder="Optional feedback for the AI (e.g. shorter, more playful)"
              value={feedback[idea.id] || ""} onChange={(e) => setFeedback({ ...feedback, [idea.id]: e.target.value })} />
            <button onClick={() => generateOne(idea)} disabled={busy !== ""} className={btnGhost}>
              {busy === idea.id ? <><Spinner /> Writing</> : posts[idea.id] ? "Regenerate" : "Generate"}
            </button>
          </div>
        </div>
      ))}

      <div className="flex justify-end">
        {missing > 0 ? (
          <button onClick={generateMissing} disabled={busy !== ""} className={btnPrimary}>
            {busy !== "" ? <><Spinner /> Generating...</> : `Generate ${missing} post${missing > 1 ? "s" : ""} and continue →`}
          </button>
        ) : (
          <button onClick={onDone} disabled={busy !== ""} className={btnPrimary}>Continue to review →</button>
        )}
      </div>
    </div>
  );
}