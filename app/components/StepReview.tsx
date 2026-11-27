"use client";

import { Dispatch, SetStateAction, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Design, Idea, Post } from "@/lib/types";
import { Spinner, btnGhost, btnPrimary, field } from "./ui";

type CheckItem = {
  id: string; where: string; text: string;
  kind: "caption" | "headline" | "body" | "alt";
  index: number; status: string; evidence: string; fix: string;
  rules: { type: string; message: string }[]; flagged: boolean;
};

const headlineSize = (t: string) => (t.length > 45 ? 64 : t.length > 28 ? 74 : 84);

const saveBlob = (blob: Blob, name: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
};

export default function StepReview({
  api, analysis, ideas, posts, setPosts, design,
}: {
  api: (url: string, payload: any) => Promise<any>;
  analysis: any;
  ideas: Idea[];
  posts: Record<string, Post>;
  setPosts: Dispatch<SetStateAction<Record<string, Post>>>;
  design: Design;
}) {
  const [checks, setChecks] = useState<Record<string, CheckItem[]>>({});
  const [checking, setChecking] = useState("");
  const [error, setError] = useState("");
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  function edit(id: string, fn: (p: Post) => Post) {
    setPosts((p) => ({ ...p, [id]: fn(p[id]) }));
  }

  async function runCheck(idea: Idea) {
    setChecking(idea.id);
    setError("");
    try {
      const data = await api("/api/check", {
        analysis,
        post: posts[idea.id],
        allowPrices: /price|sale|offer|discount|akcij|cijen/i.test(`${idea.title} ${idea.goal}`),
      });
      setChecks((c) => ({ ...c, [idea.id]: data.items }));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setChecking("");
    }
  }

  const dismiss = (ideaId: string, itemId: string) =>
    setChecks((c) => ({ ...c, [ideaId]: (c[ideaId] || []).filter((x) => x.id !== itemId) }));

  function applyFix(ideaId: string, item: CheckItem, replacement: string) {
    edit(ideaId, (p) => {
      if (item.kind === "caption") return { ...p, caption: p.caption.replace(item.text, replacement) };
      if (item.kind === "alt") return { ...p, alt_text: replacement };
      return { ...p, slides: p.slides.map((s, j) => (j === item.index ? { ...s, [item.kind]: replacement } : s)) };
    });
    dismiss(ideaId, item.id);
  }

  async function download(key: string, name: string) {
    const node = refs.current[key];
    if (!node) return;
    const url = await toPng(node, {
      width: 1080, height: 1080, pixelRatio: 1,
      style: { transform: "scale(1)", transformOrigin: "top left" },
    });
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
  }

  // Chrome may ask "Allow multiple downloads?" the first time. Click Allow.
  async function downloadAll() {
    for (const [n, idea] of ideas.entries()) {
      const post = posts[idea.id];
      if (!post) continue;
      for (let i = 0; i < post.slides.length; i++) {
        await download(`${idea.id}-${i}`, `post${n + 1}-slide${i + 1}.png`);
        await new Promise((r) => setTimeout(r, 300));
      }
    }
  }

  function downloadCaptions() {
    const text = ideas
      .map((idea, n) => {
        const p = posts[idea.id];
        if (!p) return `POST ${n + 1}: ${idea.title}\n(not generated)\n`;
        return `POST ${n + 1}: ${idea.title}\nFormat: ${idea.format}\nGoal: ${idea.goal}\n\n${p.caption}\n\n${p.hashtags.join(" ")}\n\nAlt text: ${p.alt_text}\n`;
      })
      .join("\n-----\n\n");
    saveBlob(new Blob([text], { type: "text/plain" }), "captions.txt");
  }

  if (ideas.some((i) => !posts[i.id])) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500">
        Generate the posts in step 3 first.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">Review and export</h2>
          <p className="text-sm text-zinc-500">Edit the text, run the fact check, then download.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={downloadAll} className={btnGhost}>Download all PNGs</button>
          <button onClick={downloadCaptions} className={btnGhost}>Download captions (.txt)</button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {ideas.map((idea, n) => {
        const post = posts[idea.id];
        const productImg = design.product[idea.id];
        const issues = checks[idea.id]?.filter((x) => x.flagged) ?? [];
        return (
          <div key={idea.id} className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-zinc-900">Post {n + 1}: {idea.title}</h3>

            <div className="flex flex-wrap gap-5">
              {post.slides.map((s, i) => {
                const key = `${idea.id}-${i}`;
                const showProduct = productImg && (post.slides.length === 1 || i === 0 || i === post.slides.length - 1);
                return (
                  <div key={key} className="w-[360px] space-y-2">
                    <div style={{ width: 360, height: 360, overflow: "hidden" }} className="rounded-lg border border-zinc-200 shadow">
                      <div
                        ref={(el) => { refs.current[key] = el; }}
                        style={{
                          width: 1080, height: 1080, transform: "scale(0.3333)", transformOrigin: "top left",
                          background: design.bg, color: design.fg, position: "relative", padding: 90,
                          fontFamily: "Arial, Helvetica, sans-serif", boxSizing: "border-box",
                        }}
                      >
                        {design.logo && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={design.logo} alt="logo" style={{ height: 80, objectFit: "contain" }} />
                        )}
                        <div style={{ position: "absolute", left: 90, right: 90, top: 260 }}>
                          <div style={{ width: 120, height: 12, background: design.accent, marginBottom: 40 }} />
                          <div style={{ fontSize: headlineSize(s.headline), fontWeight: 800, lineHeight: 1.05 }}>{s.headline}</div>
                          <div style={{ fontSize: 40, marginTop: 36, lineHeight: 1.3, maxWidth: showProduct ? 520 : 900 }}>{s.body}</div>
                        </div>
                        {showProduct && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={productImg} alt="product"
                            style={{ position: "absolute", right: 70, bottom: 130, height: 440, maxWidth: 440, objectFit: "contain" }} />
                        )}
                        <div style={{ position: "absolute", left: 90, bottom: 60, fontSize: 32, opacity: 0.8 }}>
                          {analysis.instagram_handle}
                        </div>
                        {post.slides.length > 1 && (
                          <div style={{ position: "absolute", right: 90, bottom: 60, fontSize: 32, color: design.accent }}>
                            {i + 1}/{post.slides.length}
                          </div>
                        )}
                      </div>
                    </div>
                    <input className={field} value={s.headline}
                      onChange={(e) => edit(idea.id, (p) => ({ ...p, slides: p.slides.map((x, j) => (j === i ? { ...x, headline: e.target.value } : x)) }))} />
                    <textarea className={field} rows={2} value={s.body}
                      onChange={(e) => edit(idea.id, (p) => ({ ...p, slides: p.slides.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)) }))} />
                    <button onClick={() => download(key, `post${n + 1}-slide${i + 1}.png`)} className={btnGhost}>Download PNG</button>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <textarea className={field} rows={4} value={post.caption}
                onChange={(e) => edit(idea.id, (p) => ({ ...p, caption: e.target.value }))} />
              <p className="text-sm text-zinc-600">{post.hashtags.join(" ")}</p>
              <button className={btnGhost}
                onClick={() => navigator.clipboard.writeText(`${post.caption}\n\n${post.hashtags.join(" ")}`)}>
                Copy caption
              </button>
            </div>

            <div className="space-y-3 border-t border-zinc-200 pt-4">
              <button onClick={() => runCheck(idea)} disabled={checking !== ""} className={btnPrimary}>
                {checking === idea.id ? <><Spinner /> Checking</> : "Check facts"}
              </button>
              <p className="text-xs text-zinc-500">Run this last. If you edit the text afterwards, run it again.</p>

              {checks[idea.id] && (
                <div className="space-y-2 text-sm">
                  <p className="font-medium text-zinc-800">
                    {issues.length === 0
                      ? "No open issues. Still read it once yourself."
                      : `${issues.length} of ${checks[idea.id].length} statements need a look`}
                  </p>
                  {issues.map((item) => (
                    <div key={item.id} className="space-y-1 rounded-lg border border-red-300 bg-red-50 p-3 text-zinc-900">
                      <p className="text-xs text-zinc-600">{item.where}</p>
                      <p>“{item.text}”</p>
                      {item.rules.map((r, k) => <p key={k} className="text-red-700">Rule: {r.message}</p>)}
                      {item.status === "unsupported" && <p className="text-red-700">AI: no source backs this statement.</p>}
                      {item.evidence && <p className="text-xs text-zinc-600">Note: {item.evidence}</p>}
                      {item.fix && (
                        <>
                          <p>Suggested: “{item.fix}”</p>
                          <button className={btnGhost} onClick={() => applyFix(idea.id, item, item.fix)}>Apply fix</button>
                        </>
                      )}
                      <button className={`${btnGhost} ml-2`} onClick={() => dismiss(idea.id, item.id)}>Keep as is</button>
                    </div>
                  ))}
                  <details className="text-xs text-zinc-600">
                    <summary className="cursor-pointer">Statements that passed</summary>
                    {checks[idea.id].filter((x) => !x.flagged).map((x) => (
                      <p key={x.id}>✓ {x.where}: {x.status === "supported" ? x.evidence : "generic wording"}</p>
                    ))}
                  </details>
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5">
        <p className="mb-3 font-semibold text-zinc-900">Final review</p>
        <div className="space-y-2 text-sm text-zinc-800">
          {ideas.map((idea, n) => {
            const ck = checks[idea.id];
            const rows: [string, boolean][] = [
              ["text written", !!posts[idea.id]],
              ["logo added", !!design.logo],
              ["product photo", !idea.product || !!design.product[idea.id]],
              ["facts checked, no open issues", !!ck && ck.every((x) => !x.flagged)],
            ];
            return (
              <div key={idea.id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="w-24 font-medium">Post {n + 1}</span>
                {rows.map(([label, ok]) => (
                  <span key={label} className={ok ? "text-emerald-700" : "text-zinc-400"}>{ok ? "✓" : "○"} {label}</span>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}