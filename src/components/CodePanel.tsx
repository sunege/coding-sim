import { useEffect, useRef } from "react";
import { useSimulatorStore } from "../store/useSimulatorStore";
import ArrayBaseToggle from "./ArrayBaseToggle";

// 行の [start, end) の部分を濃いハイライトで表示する
export function highlightSpan(line: string, [start, end]: [number, number]) {
  const s = Math.max(0, Math.min(start, line.length));
  const e = Math.max(s, Math.min(end, line.length));
  return (
    <>
      {line.slice(0, s)}
      <span className="bg-amber-600 text-white rounded px-0.5">{line.slice(s, e)}</span>
      {line.slice(e)}
    </>
  );
}

export default function CodePanel() {
  const source = useSimulatorStore((s) => s.source);
  const editSource = useSimulatorStore((s) => s.editSource);
  const frames = useSimulatorStore((s) => s.frames);
  const currentStep = useSimulatorStore((s) => s.currentStep);

  const running = frames.length > 0;
  const lines = source.replace(/\n$/, "").split("\n");
  const anim = running ? frames[currentStep]?.animation : undefined;
  const currentLine = running ? frames[currentStep]?.currentLine ?? 0 : 0;
  const nextLine = running ? frames[currentStep + 1]?.currentLine ?? 0 : 0;
  // 計算・比較ステップでは、評価中の式の部分だけを強調する
  const span =
    anim && (anim.type === "Calculation" || anim.type === "Comparison")
      ? anim.span
      : undefined;

  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);

  // ハイライト行がコード枠の中央付近に来るよう自動スクロールする
  useEffect(() => {
    const c = containerRef.current;
    const el = activeRef.current;
    if (!c || !el) return;
    // el は relative なコンテナを基準にした位置（offsetTop）を持つ
    const target = el.offsetTop - c.clientHeight / 2 + el.offsetHeight / 2;
    const max = c.scrollHeight - c.clientHeight;
    c.scrollTop = Math.max(0, Math.min(target, max));
  }, [currentStep, currentLine]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold text-slate-600">コード</h2>
          <ArrayBaseToggle />
        </div>
        {running && (
          <button
            className="text-xs px-2 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700"
            onClick={() => editSource(source)}
          >
            編集に戻る
          </button>
        )}
      </div>

      {running ? (
        <div
          ref={containerRef}
          className="relative font-mono text-sm bg-slate-900 rounded-lg p-3 overflow-auto flex-1"
        >
          {lines.map((line, i) => {
            const ln = i + 1;
            const isCurrent = ln === currentLine;
            const isNext = ln === nextLine && !isCurrent;
            return (
              <div
                key={i}
                ref={isCurrent ? activeRef : undefined}
                className={`flex rounded px-1 transition-colors ${
                  isCurrent
                    ? "bg-amber-400/90 text-slate-900"
                    : isNext
                    ? "bg-amber-400/20 text-slate-100"
                    : "text-slate-300"
                }`}
              >
                <span className="select-none w-6 text-right pr-2 opacity-50">
                  {ln}
                </span>
                <span className="whitespace-pre">
                  {isCurrent ? "▶ " : "  "}
                  {isCurrent && span ? highlightSpan(line, span) : line}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <textarea
          className="font-mono text-sm bg-slate-900 text-slate-100 rounded-lg p-3 flex-1 resize-none outline-none focus:ring-2 focus:ring-amber-400"
          spellCheck={false}
          value={source}
          onChange={(e) => editSource(e.target.value)}
        />
      )}
    </div>
  );
}
