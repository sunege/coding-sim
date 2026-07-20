import { useSimulatorStore } from "../store/useSimulatorStore";
import { highlightSpan } from "./CodePanel";

// 実行中の行だけをコードから抜き出して状態パネルの最上部に表示する。
// 中央のコードと右パネルの間で視線を往復させずに済むようにするためのもの。
export default function CurrentLinePanel() {
  const source = useSimulatorStore((s) => s.source);
  const frame = useSimulatorStore((s) => s.frames[s.currentStep]);
  if (!frame) return null;

  const currentLine = frame.currentLine ?? 0;
  const lines = source.replace(/\n$/, "").split("\n");
  const line = lines[currentLine - 1] ?? "";
  const anim = frame.animation;
  // 計算・比較のステップでは評価中の式の部分だけを強調する（コードパネルと同じ挙動）
  const span =
    anim && (anim.type === "Calculation" || anim.type === "Comparison")
      ? anim.span
      : undefined;

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-200 px-2 py-1.5 overflow-x-auto">
      <div className="flex items-center gap-2 font-mono text-sm">
        <span className="shrink-0 text-[10px] leading-none text-amber-300/80 tabular-nums">
          {currentLine}行目
        </span>
        <div className="flex items-center rounded px-1 bg-amber-400/90 text-slate-900 min-w-0">
          <span className="whitespace-pre">
            {"▶ "}
            {span ? highlightSpan(line, span) : line}
          </span>
        </div>
      </div>
    </div>
  );
}
