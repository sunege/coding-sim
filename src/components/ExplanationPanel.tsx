import { AnimatePresence, motion } from "framer-motion";
import { useSimulatorStore } from "../store/useSimulatorStore";

export default function ExplanationPanel() {
  const frame = useSimulatorStore((s) => s.frames[s.currentStep]);
  const error = useSimulatorStore((s) => s.error);

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-300 p-3 text-red-800">
        <span className="font-bold">
          {error.line > 0 ? `${error.line}行目: ` : ""}エラー
        </span>
        <span className="ml-2">{error.message}</span>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 flex items-center">
      <AnimatePresence mode="wait">
        <motion.p
          key={frame?.step ?? -1}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
          transition={{ duration: 0.2 }}
          className="text-sm text-slate-700"
        >
          {frame ? frame.message : "「実行」を押すとプログラムが動き出します"}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
