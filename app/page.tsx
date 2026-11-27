"use client";

import { useState } from "react";
import Stepper from "./components/Stepper";
import StepBrief from "./components/StepBrief";
import StepIdeas from "./components/StepIdeas";
import StepDesign from "./components/StepDesign";
import StepReview from "./components/StepReview";
import { Spinner, btnGhost, btnPrimary, useElapsed } from "./components/ui";
import {
  Brief, Design, Idea, Post,
  analysisSignature, emptyBrief, emptyDesign,
} from "@/lib/types";

const LABELS = [
  { title: "Brief", hint: "Brand and goals" },
  { title: "Ideas", hint: "Choose your posts" },
  { title: "Design", hint: "Assets and text" },
  { title: "Review", hint: "Check and export" },
];

export default function Home() {
  const [step, setStep] = useState(0);
  const [brief, setBrief] = useState<Brief>(emptyBrief);
  const [analysis, setAnalysis] = useState<any>(null);
  const [analysisSig, setAnalysisSig] = useState("");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [posts, setPosts] = useState<Record<string, Post>>({});
  const [design, setDesign] = useState<Design>(emptyDesign);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [askRerun, setAskRerun] = useState(false);
  const seconds = useElapsed(loading);

  const patch = (p: Partial<Brief>) => setBrief((b) => ({ ...b, ...p }));
  const fullFocus = brief.extra ? `${brief.focus}. ${brief.extra}` : brief.focus;
  const sig = analysisSignature(brief);
  const changed = !!analysis && sig !== analysisSig;
  const chosen = ideas.filter((i) => selected.includes(i.id));
  const allGenerated = chosen.length > 0 && chosen.every((i) => posts[i.id]);
  const maxStep = !analysis ? 0 : !selected.length ? 1 : allGenerated ? 3 : 2;

  async function api(url: string, payload: any) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: brief.provider,
        language: brief.language,
        apiKey: brief.apiKey,
        ...payload,
      }),
    });
    const text = await res.text();
    let data: any;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Status ${res.status}, body: "${text.slice(0, 200)}"`);
    }
    if (!res.ok) throw new Error(data.error);
    return data;
  }

  // The handle typed by the user overrides what the model could not find.
  function withOverrides(a: any) {
    const out = { ...a };
    if (brief.handle.trim()) out.instagram_handle = brief.handle.trim();
    return out;
  }

  async function runAnalysis() {
    setLoading(true);
    setError("");
    setAskRerun(false);
    try {
      const data = await api("/api/analyze", { brand: brief.brand, website: brief.website, focus: fullFocus });
      setAnalysis(withOverrides(data.analysis));
      setAnalysisSig(sig);
      setIdeas([]);
      setSelected([]);
      setPosts({});
      setStep(1);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function keepAnalysis() {
    setAnalysis(withOverrides(analysis));
    setAnalysisSig(sig);
    setAskRerun(false);
    setStep(1);
  }

  function next() {
    setError("");
    if (step === 0) {
      if (!analysis) return void runAnalysis();
      if (changed) return setAskRerun(true);
      setAnalysis(withOverrides(analysis));
      setStep(1);
    } else if (step === 1 && selected.length) {
      setStep(2);
    } else if (step === 2 && allGenerated) {
      setStep(3);
    }
  }

  function back() {
    setError("");
    setAskRerun(false);
    setStep((s) => Math.max(0, s - 1));
  }

  function downloadProject() {
    const { apiKey: _omit, ...safeBrief } = brief;
    const project = { brief: safeBrief, analysis, analysisSig, ideas, selected, posts, design };
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(brief.brand || "project").replace(/\s+/g, "-")}-project.json`;
    a.click();
  }

  async function loadProject(file: File | undefined) {
    if (!file) return;
    try {
      const p = JSON.parse(await file.text());
      const b: Brief = { ...emptyBrief, ...(p.brief || {}), apiKey: brief.apiKey };
      setBrief(b);
      setAnalysis(p.analysis ?? null);
      setAnalysisSig(p.analysisSig ?? analysisSignature(b));
      setIdeas(p.ideas ?? []);
      setSelected(p.selected ?? []);
      setPosts(p.posts ?? {});
      setDesign({ ...emptyDesign, ...(p.design || {}) });
      setStep(!p.analysis ? 0 : p.selected?.length ? 2 : 1);
      setError("");
      setAskRerun(false);
    } catch {
      setError("Could not read the project file.");
    }
  }

  const nextLabel =
    step === 0
      ? analysis ? "Next: choose ideas" : "Analyze brand and continue"
      : step === 1
      ? "Next: design"
      : "Next: review";

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-100 to-white text-zinc-900">
      <header className="bg-gradient-to-r from-zinc-900 via-zinc-800 to-orange-600 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Brand Post Studio</h1>
            <p className="text-sm text-white/70">From a brand and a website to three ready Instagram posts.</p>
          </div>
          <div className="flex gap-2 text-sm">
            <button onClick={downloadProject} disabled={!analysis}
              className="rounded-lg border border-white/30 px-3 py-1.5 transition hover:bg-white/10 disabled:opacity-40">
              Download project
            </button>
            <label className="cursor-pointer rounded-lg border border-white/30 px-3 py-1.5 transition hover:bg-white/10">
              Load project
              <input type="file" accept="application/json" className="hidden"
                onChange={(e) => { loadProject(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <Stepper step={step} setStep={setStep} maxStep={maxStep} labels={LABELS} />
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8">
          <div className={step === 0 ? "" : "hidden"}>
            <StepBrief brief={brief} onChange={patch} analysis={analysis} changed={changed}
              design={design} setDesign={setDesign} />
          </div>
          {analysis && (
            <div className={step === 1 ? "" : "hidden"}>
              <StepIdeas key={analysisSig} api={api} analysis={analysis} focus={fullFocus}
                ideas={ideas} setIdeas={setIdeas} selected={selected} setSelected={setSelected} />
            </div>
          )}
          {analysis && (
            <div className={step === 2 ? "" : "hidden"}>
              <StepDesign key={analysisSig} api={api} analysis={analysis} ideas={chosen}
                website={brief.website} posts={posts} setPosts={setPosts}
                design={design} setDesign={setDesign} onDone={() => setStep(3)} />
            </div>
          )}
          {analysis && (
            <div className={step === 3 ? "" : "hidden"}>
              <StepReview key={analysisSig} api={api} analysis={analysis} ideas={chosen}
                posts={posts} setPosts={setPosts} design={design} />
            </div>
          )}
        </div>

        {askRerun && (
          <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
            <p className="font-semibold">You changed the briefing after the analysis.</p>
            <p>Re-running replaces the analysis and clears ideas and generated posts. Keeping it uses the current analysis (the handle is still applied).</p>
            <div className="flex gap-2">
              <button onClick={runAnalysis} className={btnPrimary}>Re-run analysis</button>
              <button onClick={keepAnalysis} className={btnGhost}>Keep current analysis</button>
            </div>
          </div>
        )}

        {loading && (
          <p className="flex items-center gap-2 text-sm text-zinc-600">
            <Spinner /> Researching the brand... {seconds}s. Free AI tiers can be slow or busy.
          </p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex items-center justify-between">
          <button onClick={back} disabled={step === 0 || loading} className={btnGhost}>← Back</button>
          {step < 3 ? (
            <button onClick={next}
              disabled={loading || (step === 0 && !brief.brand) || (step === 1 && selected.length === 0) || (step === 2 && !allGenerated)}
              className={btnPrimary}>
              {loading ? <><Spinner /> Working...</> : `${nextLabel} →`}
            </button>
          ) : (
            <span className="text-sm text-zinc-500">Last step. Download your PNGs, captions and project file.</span>
          )}
        </div>
      </main>
    </div>
  );
}