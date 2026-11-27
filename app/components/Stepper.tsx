"use client";

export default function Stepper({
  step,
  setStep,
  maxStep,
  labels,
}: {
  step: number;
  setStep: (n: number) => void;
  maxStep: number;
  labels: { title: string; hint: string }[];
}) {
  return (
    <ol className="flex items-center">
      {labels.map((l, i) => {
        const done = i < step;
        const current = i === step;
        const locked = i > maxStep;
        return (
          <li key={l.title} className="flex flex-1 items-center last:flex-none">
            <button
              disabled={locked}
              onClick={() => setStep(i)}
              className="flex items-center gap-3 disabled:cursor-not-allowed"
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition ${
                  current
                    ? "bg-zinc-900 text-white ring-4 ring-zinc-900/10"
                    : done
                    ? "bg-emerald-500 text-white"
                    : locked
                    ? "bg-zinc-200 text-zinc-400"
                    : "border border-zinc-300 bg-white text-zinc-700"
                }`}
              >
                {done ? "✓" : i + 1}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-semibold text-zinc-900">{l.title}</span>
                <span className="block text-xs text-zinc-500">{l.hint}</span>
              </span>
            </button>
            {i < labels.length - 1 && (
              <span className={`mx-4 h-0.5 flex-1 rounded ${i < step ? "bg-emerald-500" : "bg-zinc-200"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}