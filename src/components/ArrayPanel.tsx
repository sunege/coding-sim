import { AnimatePresence, motion } from "framer-motion";
import { useSimulatorStore } from "../store/useSimulatorStore";
import { RefCell, Value } from "../types";

export default function ArrayPanel() {
  const frame = useSimulatorStore((s) => s.frames[s.currentStep]);
  const base = useSimulatorStore((s) => s.arrayBase);
  const anim = frame?.animation;

  // オレンジ＝書き込み（代入先）、青＝参照（読み取り）
  let activeCells: RefCell[] = [];
  let sourceCells: RefCell[] = [];
  if (anim?.type === "ArrayWrite" || anim?.type === "ArrayAssignTarget") {
    activeCells = [{ name: anim.name, indices: anim.indices }];
  } else if (anim?.type === "ArrayRead") {
    sourceCells = [{ name: anim.name, indices: anim.indices }];
  }
  // 計算・判定・代入・関数の右辺が参照しているセルも青
  if (anim && "refCells" in anim && anim.refCells) {
    sourceCells = sourceCells.concat(anim.refCells);
  }
  // 配列名そのものの参照（要素数(A) など）→ 配列全体を青
  const sourceArrays: string[] =
    anim && "refArrays" in anim ? anim.refArrays ?? [] : [];

  const arrays = frame ? Object.entries(frame.arrays) : [];

  return (
    <div className="h-full">
      <h2 className="text-xs font-bold text-slate-500 mb-1.5">配列</h2>
      {arrays.length === 0 ? (
        <p className="text-slate-400 text-xs">（まだ配列はありません）</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {arrays.map(([name, values]) => {
            const active = activeCells.filter((c) => c.name === name);
            const source = sourceCells.filter((c) => c.name === name);
            const sourceWhole = sourceArrays.includes(name);
            const is2D = values.length > 0 && Array.isArray(values[0]);
            return is2D ? (
              <Grid key={name} name={name} rows={values as Value[][]} base={base} active={active} source={source} sourceWhole={sourceWhole} />
            ) : (
              <Row key={name} name={name} values={values} base={base} active={active} source={source} sourceWhole={sourceWhole} />
            );
          })}
        </div>
      )}
    </div>
  );
}

// セルのハイライト種別（オレンジ優先）
type Highlight = "active" | "source" | "none";
function cellHighlight(
  r: number,
  c: number | undefined,
  active: RefCell[],
  source: RefCell[],
  base: number,
  sourceWhole: boolean
): Highlight {
  const match = (cells: RefCell[]) =>
    cells.some((cell) => {
      if (cell.indices[0] - base !== r) return false;
      if (c === undefined || cell.indices.length < 2) return true;
      return cell.indices[1] - base === c;
    });
  if (match(active)) return "active";
  if (sourceWhole || match(source)) return "source";
  return "none";
}

function fmtCell(v: Value): string {
  return Array.isArray(v) ? `[${v.map(fmtCell).join(", ")}]` : String(v);
}

function Cell({ value, highlight }: { value: Value; highlight: Highlight }) {
  const style =
    highlight === "active"
      ? "border-amber-500 bg-amber-100 text-amber-900 relative z-10"
      : highlight === "source"
      ? "border-sky-400 bg-sky-50 text-sky-900 relative z-10"
      : "border-slate-300 bg-white text-slate-800";
  return (
    <motion.div
      animate={highlight !== "none" ? { scale: [1, 1.18, 1] } : { scale: 1 }}
      transition={{ duration: 0.4 }}
      className={`w-10 h-10 flex items-center justify-center border-2 rounded-md m-px font-mono text-sm ${style}`}
    >
      <AnimatePresence mode="popLayout">
        <motion.span
          key={fmtCell(value)}
          initial={{ y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 10, opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {fmtCell(value)}
        </motion.span>
      </AnimatePresence>
    </motion.div>
  );
}

// 一次元配列
function Row({
  name,
  values,
  base,
  active,
  source,
  sourceWhole,
}: {
  name: string;
  values: Value[];
  base: number;
  active: RefCell[];
  source: RefCell[];
  sourceWhole: boolean;
}) {
  return (
    <div>
      <span className="text-[10px] text-slate-500 font-mono">{name}</span>
      <div className="flex mt-0.5">
        {values.map((value, i) => (
          <div key={i} className="flex flex-col items-center">
            <Cell value={value} highlight={cellHighlight(i, undefined, active, source, base, sourceWhole)} />
            <span className="text-[10px] leading-none text-slate-400 mt-0.5 font-mono">{i + base}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// 二次元配列（グリッド表示。行・列に添字ラベルを付ける）
function Grid({
  name,
  rows,
  base,
  active,
  source,
  sourceWhole,
}: {
  name: string;
  rows: Value[][];
  base: number;
  active: RefCell[];
  source: RefCell[];
  sourceWhole: boolean;
}) {
  const colCount = rows.reduce((m, r) => Math.max(m, r.length), 0);

  return (
    <div>
      <span className="text-[10px] text-slate-500 font-mono">{name}</span>
      <div className="inline-block mt-0.5">
        {/* 列の添字ラベル */}
        <div className="flex">
          <div className="w-5 shrink-0" />
          {Array.from({ length: colCount }, (_, c) => (
            <div key={c} className="w-10 m-px text-center text-[10px] text-slate-400 font-mono">
              {c + base}
            </div>
          ))}
        </div>
        {rows.map((row, r) => (
          <div key={r} className="flex items-center">
            {/* 行の添字ラベル */}
            <div className="w-5 shrink-0 text-right pr-1 text-[10px] text-slate-400 font-mono">
              {r + base}
            </div>
            {row.map((value, c) => (
              <Cell
                key={c}
                value={value}
                highlight={cellHighlight(r, c, active, source, base, sourceWhole)}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
