import { AnimatePresence, motion } from "framer-motion";
import { useSimulatorStore } from "../store/useSimulatorStore";

export default function VariablePanel() {
  const frame = useSimulatorStore((s) => s.frames[s.currentStep]);
  const anim = frame?.animation;

  // 書き込み（オレンジ）: 代入先・代入
  const activeName =
    anim?.type === "VariableAssignment" || anim?.type === "AssignTarget"
      ? anim.name
      : undefined;
  // 参照（青）: 計算・判定・代入が参照している変数、単一変数の参照ステップ
  const refVars = anim && "refVars" in anim ? anim.refVars ?? [] : [];
  const readName = anim?.type === "VariableRead" ? anim.name : undefined;
  const fromName = anim?.type === "VariableAssignment" ? anim.from : undefined;

  const vars = frame?.variables ?? {};
  const entries = Object.entries(vars);
  // 新しい変数の「代入先」フレームでは、まだ存在しない箱を空（?）で見せる
  const ghostName =
    anim?.type === "AssignTarget" && anim.isNew && !(anim.name in vars)
      ? anim.name
      : undefined;

  return (
    <div className="h-full">
      <h2 className="text-xs font-bold text-slate-500 mb-1.5">変数</h2>
      {entries.length === 0 && !ghostName ? (
        <p className="text-slate-400 text-xs">（まだ変数はありません）</p>
      ) : (
        <div className="flex flex-wrap gap-x-2.5 gap-y-1.5">
          <AnimatePresence>
            {entries.map(([name, value]) => {
              const isActive = name === activeName;
              const isSource =
                name === fromName || name === readName || refVars.includes(name);
              return (
                <motion.div
                  key={name}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex flex-col items-center"
                >
                  <span className="text-[10px] leading-none text-slate-500 mb-0.5 font-mono">{name}</span>
                  <motion.div
                    animate={
                      isActive
                        ? { scale: [1, 1.15, 1] }
                        : isSource
                        ? { scale: [1, 1.08, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.4 }}
                    className={`min-w-[2.75rem] h-9 px-2.5 flex items-center justify-center rounded-lg border-2 font-mono text-base ${
                      isActive
                        ? "border-amber-500 bg-amber-100 text-amber-900"
                        : isSource
                        ? "border-sky-400 bg-sky-50 text-sky-900"
                        : "border-slate-300 bg-white text-slate-800"
                    }`}
                  >
                    <AnimatePresence mode="popLayout">
                      <motion.span
                        key={String(value)}
                        initial={{ y: -12, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 12, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        {String(value)}
                      </motion.span>
                    </AnimatePresence>
                  </motion.div>
                </motion.div>
              );
            })}
            {ghostName && (
              <motion.div
                key={`ghost-${ghostName}`}
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex flex-col items-center"
              >
                <span className="text-[10px] leading-none text-slate-500 mb-0.5 font-mono">{ghostName}</span>
                <div className="min-w-[2.75rem] h-9 px-2.5 flex items-center justify-center rounded-lg border-2 border-dashed border-amber-500 bg-amber-50 text-amber-400 font-mono text-base">
                  ?
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
