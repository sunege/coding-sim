import { AnimatePresence, motion } from "framer-motion";
import { useSimulatorStore } from "../store/useSimulatorStore";
import { AnimationEvent } from "../types";

type CalcView = { expr: string; substituted: string; result: string };

function toView(anim: AnimationEvent | undefined): CalcView | undefined {
  if (anim?.type === "Calculation")
    return { expr: anim.expr, substituted: anim.substituted, result: String(anim.result) };
  if (anim?.type === "Comparison")
    return { expr: anim.expr, substituted: anim.substituted, result: anim.result ? "真" : "偽" };
  return undefined;
}

// 計算式の代入や条件判定の過程を「式 → 値を入れた式 → 結果」で見せる。
export default function CalculationPanel() {
  const frames = useSimulatorStore((s) => s.frames);
  const currentStep = useSimulatorStore((s) => s.currentStep);
  const frame = frames[currentStep];
  const anim = frame?.animation;

  // 現在が計算・判定ならそれを表示。そうでなければ同じ行内の直近の計算・判定を
  // 探して表示し続ける（代入先・代入のステップでも結果を残す）。
  let calc = toView(anim);
  if (!calc && frame) {
    for (let k = currentStep - 1; k >= 0; k--) {
      if (frames[k].currentLine !== frame.currentLine) break;
      const v = toView(frames[k].animation);
      if (v) {
        calc = v;
        break;
      }
    }
  }

  return (
    <div>
      <h2 className="text-xs font-bold text-slate-500 mb-1.5">計算・判定エリア</h2>
      <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 min-h-[3.25rem] flex items-center">
        {!calc ? (
          <p className="text-slate-400 text-xs">
            （計算式の代入や条件の判定を実行すると、ここに過程が表示されます）
          </p>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${calc.expr}=${calc.substituted}=${calc.result}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="font-mono text-base flex flex-wrap items-center gap-x-2.5 gap-y-1"
            >
              <Row label="式" value={calc.expr} className="text-slate-700" />
              <Arrow />
              <motion.span
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15, duration: 0.25 }}
              >
                <Row label="値" value={calc.substituted} className="text-sky-700" />
              </motion.span>
              <Arrow />
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.35, duration: 0.3 }}
              >
                <Row
                  label="結果"
                  value={String(calc.result)}
                  className="text-amber-700 font-bold"
                  boxed
                />
              </motion.span>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  className = "",
  boxed = false,
}: {
  label: string;
  value: string;
  className?: string;
  boxed?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-[10px] text-slate-400 font-sans">{label}</span>
      <span
        className={`${className} ${
          boxed ? "px-2 py-0.5 rounded-lg bg-amber-100 border-2 border-amber-400" : ""
        }`}
      >
        {value}
      </span>
    </span>
  );
}

function Arrow() {
  return <span className="text-slate-400">→</span>;
}
