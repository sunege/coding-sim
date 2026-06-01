import { useSimulatorStore } from "../store/useSimulatorStore";

// 配列の添字の始まり（0 / 1）を切り替えるトグル。コードのタイトル横に置く。
export default function ArrayBaseToggle() {
  const arrayBase = useSimulatorStore((s) => s.arrayBase);
  const setArrayBase = useSimulatorStore((s) => s.setArrayBase);
  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-slate-500">配列の添字</span>
      {([0, 1] as const).map((b) => (
        <button
          key={b}
          onClick={() => setArrayBase(b)}
          className={`text-xs px-2 py-0.5 rounded ${
            arrayBase === b
              ? "bg-slate-700 text-white"
              : "bg-slate-200 text-slate-600 hover:bg-slate-300"
          }`}
        >
          {b}から
        </button>
      ))}
    </div>
  );
}
