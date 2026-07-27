import { useEffect, useRef } from "react";
import { useSimulatorStore } from "../store/useSimulatorStore";

export default function OutputPanel() {
  const frame = useSimulatorStore((s) => s.frames[s.currentStep]);
  const currentStep = useSimulatorStore((s) => s.currentStep);
  const output = frame?.output ?? [];
  const ref = useRef<HTMLDivElement>(null);

  // 新しい出力が出たら最下行が見えるよう一番下までスクロールする
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [output.length, currentStep]);

  return (
    // 親（表示ペイン）の高さはドラッグで変わるので、出力ボックスは残りを埋める
    <div className="h-full min-h-0 flex flex-col">
      <h2 className="text-sm font-bold text-slate-600 mb-2 shrink-0">表示</h2>
      <div
        ref={ref}
        className="flex-1 min-h-0 font-mono text-sm leading-5 bg-slate-800 text-emerald-300 rounded-lg px-3 py-2 overflow-y-auto whitespace-pre-wrap"
      >
        {output.length === 0 ? (
          <span className="text-slate-500">（出力なし）</span>
        ) : (
          output.map((line, i) => <div key={i}>{line}</div>)
        )}
      </div>
    </div>
  );
}
