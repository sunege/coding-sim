import { useSimulatorStore } from "../store/useSimulatorStore";
import ArrayBaseToggle from "./ArrayBaseToggle";

// 穴埋め問題の編集表示。テンプレート（activeSample.source）を1行ずつ描き、
// 【k】を「空欄スロット」として強調する。選択済みは挿入されたコード、未選択は【k】のまま。
// 選択は左の ProblemPanel で行う（ここは読み取り専用の表示）。
export default function BlankCodeView() {
  const sample = useSimulatorStore((s) => s.activeSample);
  const selections = useSimulatorStore((s) => s.blankSelections);
  const error = useSimulatorStore((s) => s.error);
  if (!sample?.blanks) return null;

  const lines = sample.source.split("\n");
  const remaining = selections.filter((s) => s == null).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 flex-1 min-w-0 flex flex-col min-h-0 h-full">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-bold text-slate-600">
          コード（穴埋め）
          <span className="ml-2 font-normal text-xs text-slate-400">
            左の選択肢を選ぶと【 】に挿入されます
          </span>
        </h2>
        <ArrayBaseToggle />
      </div>

      {error && error.message && (
        <div className="mb-2 rounded bg-red-50 border border-red-300 px-2 py-1 text-sm text-red-800">
          {error.line > 0 ? `${error.line}行目: ` : ""}
          {error.message}
        </div>
      )}
      {remaining > 0 && !error && (
        <div className="mb-2 rounded bg-amber-50 border border-amber-300 px-2 py-1 text-sm text-amber-800">
          残り {remaining} 個の空欄を埋めると実行できます
        </div>
      )}

      <div className="flex-1 flex min-h-0 bg-slate-900 rounded-lg overflow-auto">
        <div
          className="py-3 pl-3 pr-2 text-right font-mono text-sm text-slate-500 select-none bg-slate-800/60 shrink-0"
          aria-hidden
        >
          {lines.map((_, i) => (
            <div key={i} className="leading-6">
              {i + 1}
            </div>
          ))}
        </div>
        <pre className="font-mono text-sm leading-6 text-slate-100 py-3 px-3 flex-1 whitespace-pre">
          {lines.map((line, li) => (
            <div key={li}>
              {renderLine(line, sample.blanks!, selections)}
              {line === "" && " "}
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

// 1行を、【k】マーカーでスロットに分割して描画する。
// 選択済みスロットは挿入されたコードを（緑で）、未選択は【k】を（橙で）表示する。
function renderLine(
  line: string,
  blanks: { options: string[] }[],
  selections: (number | null)[],
) {
  const parts = line.split(/(【\d+】)/);
  return parts.map((part, i) => {
    const m = part.match(/^【(\d+)】$/);
    if (!m) return <span key={i}>{part}</span>;
    const idx = Number(m[1]) - 1;
    const sel = selections[idx];
    const filled = sel != null;
    const text = filled ? (blanks[idx]?.options[sel] ?? part) : part;
    return (
      <span
        key={i}
        className={
          filled
            ? "rounded px-1 mx-0.5 bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50"
            : "rounded px-1 mx-0.5 bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/60 border border-dashed border-amber-400/50"
        }
      >
        {text}
      </span>
    );
  });
}
