"use client";

import { useEffect, useRef, useState } from "react"
import { Idea, uid } from "@/lib/types";
import { Spinner, btnGhost, btnPrimary, useElapsed } from "./ui";

export default function StepIdeas({
  api,
  analysis,
  focus,
  ideas,
  setIdeas,
  selected,
  setSelected,
}: {
  api: (url: string, payload: any) => Promise<any>;
  analysis: any;
  focus: string;
  ideas: Idea[];
  setIdeas: (i: Idea[]) => void;
  selected: string[];
  setSelected: (s: string[]) => void;
}) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const seconds = useElapsed(busy !== "");

  async function fetchIdeas(count: number, existing: Idea[]): Promise<Idea[]> {
    const data = await api("/api/ideas", { analysis, focus, existing, count });
    return (data.ideas as Omit<Idea, "id">[]).map((i) => ({ ...i, id: uid() }));
  }

  async function generateAll() {
    setBusy("all");
    setError("");
    try {
      const keep = ideas.filter((i) => selected.includes(i.id));
      const fresh = await fetchIdeas(Math.max(6 - keep.length, 1), ideas);
      setIdeas([...keep, ...fresh]);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

    const started = useRef(false);
    useEffect(() => {
    if (!started.current && ideas.length === 0) {
        started.current = true; // prevents a double request in dev mode
        generateAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

  async function regenerateOne(id: string) {
    setBusy(id);
    setError("");
    try {
      const [fresh] = await fetchIdeas(1, ideas);
      if (fresh) {
        setIdeas(ideas.map((i) => (i.id === id ? fresh : i)));
        setSelected(selected.filter((s) => s !== id));
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  function toggle(id: string) {
    setSelected(
      selected.includes(id) ? selected.filter((x) => x !== id) : selected.length < 3 ? [...selected, id] : selected
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">Pick up to 3 ideas</h2>
          <p className="text-sm text-zinc-500">
            Selected ideas are kept when you regenerate. Unsupported claims are cleaned up in step 3.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium text-zinc-700">
            {selected.length} / 3 selected
          </span>
          <button onClick={generateAll} disabled={busy !== ""} className={btnPrimary}>
            {busy === "all" ? <><Spinner /> Generating... {seconds}s</> : ideas.length ? "Regenerate all (keeps selected)" : "Generate ideas"}
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {ideas.length === 0 && busy === "" && (
        <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500">
          No ideas yet. Click <b>Generate ideas</b>. Each generation uses one AI request.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {ideas.map((idea) => {
          const isSel = selected.includes(idea.id);
          return (
            <div
              key={idea.id}
              className={`flex flex-col gap-2 rounded-xl border bg-white p-4 shadow-sm transition ${
                isSel ? "border-zinc-900 ring-2 ring-zinc-900" : "border-zinc-200 hover:shadow-md"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold text-zinc-900">{idea.title}</h3>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                    idea.format === "carousel" ? "bg-violet-100 text-violet-700" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {idea.format === "carousel" ? "Carousel" : "Single image"}
                </span>
              </div>
              <p className="text-sm text-zinc-700"><b>Goal:</b> {idea.goal}</p>
              <p className="text-sm text-zinc-700">{idea.concept}</p>
              {idea.slides?.length > 0 && (
                <ol className="list-decimal pl-5 text-sm text-zinc-700">
                  {idea.slides.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              )}
              <p className="text-sm text-zinc-500"><b>Why it fits:</b> {idea.rationale}</p>
              {idea.product && <p className="text-sm text-zinc-700"><b>Product:</b> {idea.product}</p>}
              {idea.facts_used?.length > 0 && (
                <p className="text-xs text-zinc-500"><b>Facts used:</b> {idea.facts_used.join(" · ")}</p>
              )}
              <div className="mt-auto flex gap-2 pt-2">
                <button
                  onClick={() => toggle(idea.id)}
                  disabled={busy !== ""}
                  className={isSel ? btnPrimary : btnGhost}
                >
                  {isSel ? "Selected ✓" : "Select"}
                </button>
                <button onClick={() => regenerateOne(idea.id)} disabled={busy !== ""} className={btnGhost}>
                  {busy === idea.id ? <><Spinner /> {seconds}s</> : "Regenerate this one"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}