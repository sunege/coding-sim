import { useEffect, useState } from "react";
import {
  useSimulatorStore,
  type BlankDiagnosis,
} from "../store/useSimulatorStore";
import { isInteractiveBlanks } from "../samples";

// 読み込んでいる問題のリード文・選択肢・解答を表示する。
// 穴埋め（マーカーあり）は選択肢をクリックするとコードに挿入される。
// マーカーの無い従来の blanks は選択肢を一覧表示するだけ（後方互換）。
export default function ProblemPanel({ onHide }: { onHide?: () => void }) {
  const sample = useSimulatorStore((s) => s.activeSample);
  const blankSelections = useSimulatorStore((s) => s.blankSelections);
  const setBlank = useSimulatorStore((s) => s.setBlank);
  const check = useSimulatorStore((s) => s.blankCheck);
  const checkBlanks = useSimulatorStore((s) => s.checkBlanks);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // 問題が変わったら解答表示・ヒント表示をリセットする（答え合わせ結果は store 側でリセット）
  useEffect(() => {
    setShowAnswer(false);
    setShowHint(false);
  }, [sample?.id]);

  if (!sample || (!sample.leadText && !sample.blanks && !sample.explain))
    return null;

  // 学習コースの解説（explain）を持つ問題は「問題」ではなく「解説」として見せる
  const isLesson = !!sample.explain;
  const maru = "①②③④⑤⑥⑦⑧⑨⑩";
  const interactive = isInteractiveBlanks(sample);
  const blanks = sample.blanks ?? [];
  const filledCount = blankSelections.filter((s) => s != null).length;
  const allFilled = interactive && filledCount === blanks.length;
  const hasAnswers = blanks.every((b) => typeof b.answer === "number");

  // リード文に埋め込まれた「ヒント：…」を本文と切り離す（既定では非表示）
  let leadBody = sample.leadText;
  let hintText: string | undefined;
  if (sample.leadText) {
    const m = sample.leadText.match(/\n+ヒント[：:]/);
    if (m && m.index != null) {
      leadBody = sample.leadText.slice(0, m.index).trimEnd();
      hintText = sample.leadText.slice(m.index + m[0].length).trim();
    }
  }

  return (
    <section className="rounded-xl border border-amber-200 bg-amber-50/70">
      <div className="w-full flex items-center gap-2 px-3 py-2">
        <span className="text-amber-600">{isLesson ? "📖" : "📝"}</span>
        <span className="font-bold text-slate-800 truncate">{sample.title}</span>
        {onHide && (
          <button
            onClick={onHide}
            title={isLesson ? "解説を左に隠す" : "問題を左に隠す"}
            className="ml-auto shrink-0 flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 rounded px-1.5 py-0.5 hover:bg-amber-100"
          >
            {isLesson ? "解説を隠す" : "問題を隠す"} ◀
          </button>
        )}
      </div>

      <div className="px-4 pb-3 space-y-3">
          {/* 学習コース用の解説（学ぶこと・コードのしくみ・ためしてみよう） */}
          {sample.explain && (
            <div className="space-y-3">
              {sample.explain.intro && (
                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {sample.explain.intro}
                </p>
              )}

              {sample.explain.points && sample.explain.points.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    コードのしくみ
                  </div>
                  <ul className="space-y-1">
                    {sample.explain.points.map((p, i) => (
                      <li
                        key={i}
                        className="text-sm text-slate-700 leading-relaxed flex gap-1.5"
                      >
                        <span className="text-amber-500 shrink-0">•</span>
                        <span className="whitespace-pre-wrap">{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {sample.explain.tryIt && (
                <div className="rounded-lg border border-sky-200 bg-sky-50 p-2.5">
                  <div className="text-xs font-bold text-sky-700 mb-1 flex items-center gap-1">
                    <span>🧪</span> ためしてみよう
                  </div>
                  <p className="text-sm text-sky-900 whitespace-pre-wrap leading-relaxed">
                    {sample.explain.tryIt}
                  </p>
                  <p className="mt-1.5 text-[11px] text-sky-600">
                    右のコードを書きかえて ▶ で実行し、予想と比べてみよう。
                  </p>
                </div>
              )}
            </div>
          )}

          {leadBody && (
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {leadBody}
            </p>
          )}

          {/* ヒントは既定で非表示。ボタンで表示/非表示を切り替える */}
          {hintText && (
            <div>
              <button
                onClick={() => setShowHint((v) => !v)}
                className="text-xs px-2 py-1 rounded border border-amber-300 bg-white text-amber-700 hover:bg-amber-50 flex items-center gap-1"
              >
                <span>💡</span>
                {showHint ? "ヒントを隠す" : "ヒントを見る"}
              </button>
              {showHint && (
                <p className="mt-2 text-sm text-amber-900 bg-amber-100/60 border border-amber-200 rounded p-2 whitespace-pre-wrap leading-relaxed">
                  {hintText}
                </p>
              )}
            </div>
          )}

          {sample.note && (
            <p className="text-xs text-slate-500 whitespace-pre-wrap">
              ※ {sample.note}
            </p>
          )}

          {/* 穴埋め（インタラクティブ）: 選択肢を選ぶとコードの【k】に挿入される。
              答え合わせは「答えキー照合」ではなく実行して出力を突き合わせる（BlankDiagnosis）。 */}
          {interactive && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600">
                空欄 {filledCount} / {blanks.length} を選択済み
              </div>

              {blanks.map((b, bi) => {
                const sel = blankSelections[bi];
                const allRight = check?.kind === "correct";
                return (
                  <div
                    key={bi}
                    className={`rounded-lg border bg-white p-2 ${
                      allRight ? "border-emerald-300" : "border-slate-200"
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
                      <span className="inline-flex items-center justify-center rounded bg-amber-100 text-amber-700 border border-amber-300 px-1 font-mono">
                        【{b.no ?? bi + 1}】
                      </span>
                      <span className="truncate">{b.label}</span>
                      {allRight && <span className="text-emerald-600">✓</span>}
                    </div>
                    <div className="space-y-1">
                      {b.options.map((opt, oi) => {
                        const isSel = sel === oi;
                        return (
                          <button
                            key={oi}
                            onClick={() => setBlank(bi, oi)}
                            className={`w-full text-left text-sm rounded px-2 py-1 border transition-colors font-mono ${
                              isSel
                                ? allRight
                                  ? "border-emerald-400 bg-emerald-50 text-slate-900"
                                  : "border-amber-400 bg-amber-100 text-slate-900"
                                : "border-transparent hover:bg-slate-50 text-slate-700"
                            }`}
                          >
                            <span className="text-slate-400 mr-1">
                              {maru[oi] ?? `(${oi + 1})`}
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {allFilled && hasAnswers && (
                <button
                  onClick={checkBlanks}
                  className="w-full px-3 py-1.5 rounded border border-emerald-300 bg-white text-emerald-700 font-medium hover:bg-emerald-50 flex items-center justify-center gap-1"
                >
                  <span>🔎</span> この選択で動かして確かめる
                </button>
              )}

              {check && <BlankFeedback check={check} />}
            </div>
          )}

          {/* 従来の（マーカー無し）blanks は選択肢を一覧表示するだけ */}
          {!interactive && blanks.length > 0 && (
            <div className="space-y-2">
              {blanks.map((b, bi) => (
                <div
                  key={bi}
                  className="rounded-lg border border-slate-200 bg-white p-2"
                >
                  <div className="text-xs font-medium text-slate-600 mb-1">
                    {b.label}
                  </div>
                  <ul className="text-sm text-slate-700 space-y-0.5">
                    {b.options.map((opt, oi) => (
                      <li
                        key={oi}
                        className={
                          showAnswer && b.answer === oi
                            ? "text-emerald-700 font-semibold"
                            : ""
                        }
                      >
                        {maru[oi] ?? `(${oi + 1})`} {opt}
                        {showAnswer && b.answer === oi && " ← 正解"}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {sample.answer && (
            <div>
              <button
                onClick={() => setShowAnswer((v) => !v)}
                className="text-xs px-2 py-1 rounded border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
              >
                {showAnswer ? "解答・解説を隠す" : "解答・解説を見る"}
              </button>
              {showAnswer && (
                <p className="mt-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded p-2 whitespace-pre-wrap">
                  {sample.answer}
                </p>
              )}
            </div>
          )}
        </div>
    </section>
  );
}

// 出力を1行ずつそのまま表示する（差分ハイライトなし。正解時の確認用）。
function OutputList({ lines }: { lines: string[] }) {
  if (lines.length === 0)
    return <p className="text-xs text-slate-400 font-mono px-1">（出力なし）</p>;
  return (
    <div className="font-mono text-sm rounded border border-slate-200 bg-white divide-y divide-slate-100">
      {lines.map((line, i) => (
        <div key={i} className="px-2 py-0.5 whitespace-pre-wrap text-slate-700">
          {line}
        </div>
      ))}
    </div>
  );
}

type DiffTone = "expected" | "actual";

// 配列表記 "[1, 2, 3]" を要素配列に分解する。配列でなければ null。
// 入れ子（2次元配列）にも耐えるよう、括弧の深さ0のカンマだけで区切る。
function parseArrayCells(s: string): string[] | null {
  const m = s.match(/^\[(.*)\]$/);
  if (!m) return null;
  const inner = m[1].trim();
  if (inner === "") return [];
  const cells: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === "[") depth++;
    else if (c === "]") depth--;
    else if (c === "," && depth === 0) {
      cells.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  cells.push(inner.slice(start));
  return cells.map((x) => x.trim());
}

// 1行分の出力を、相手の行と比べて差分だけ色付けして表示する。
// 両方が配列表記なら「どの要素がズレたか」をセル単位で強調。そうでなければ行全体を強調。
function DiffCellLine({
  mine,
  other,
  tone,
}: {
  mine: string;
  other?: string;
  tone: DiffTone;
}) {
  const hot =
    tone === "actual"
      ? "bg-rose-200 text-rose-900"
      : "bg-emerald-200 text-emerald-900";
  const myCells = parseArrayCells(mine);
  const otherCells = other != null ? parseArrayCells(other) : null;
  if (myCells && otherCells) {
    return (
      <span className="whitespace-pre-wrap">
        [
        {myCells.map((cell, k) => {
          const differ = cell !== otherCells[k]; // 長さ違いは undefined と比較され differ になる
          return (
            <span key={k}>
              {k > 0 ? ", " : ""}
              <span className={differ ? `rounded px-0.5 font-semibold ${hot}` : ""}>
                {cell}
              </span>
            </span>
          );
        })}
        ]
      </span>
    );
  }
  // 配列として比較できない（スカラー・文字列・片方だけ配列）ときは行全体を強調
  return <span className={`rounded px-0.5 ${hot}`}>{mine}</span>;
}

// 期待とあなたの出力を左右に並べ、食い違う行・要素を色分けして見せる。
function OutputDiff({
  expected,
  actual,
}: {
  expected: string[];
  actual: string[];
}) {
  const rows = Math.max(expected.length, actual.length);
  const column = (lines: string[], others: string[], tone: DiffTone) => (
    <div className="font-mono text-sm rounded border border-slate-200 bg-white divide-y divide-slate-100">
      {rows === 0 ? (
        <div className="px-2 py-0.5 text-slate-400">（出力なし）</div>
      ) : (
        Array.from({ length: rows }, (_, i) => {
          const mine = lines[i];
          const other = others[i];
          if (mine === undefined) {
            // 自分側にはこの行が無い（出力の行数が足りない）
            const bg = tone === "actual" ? "bg-rose-100" : "bg-emerald-100";
            return (
              <div key={i} className="px-2 py-0.5 text-slate-400">
                <span className={`rounded px-1 ${bg}`}>
                  （この行は出力されていません）
                </span>
              </div>
            );
          }
          const differs = mine !== other;
          return (
            <div
              key={i}
              className="px-2 py-0.5 whitespace-pre-wrap text-slate-700"
            >
              {differs ? (
                <DiffCellLine mine={mine} other={other} tone={tone} />
              ) : (
                mine
              )}
            </div>
          );
        })
      )}
    </div>
  );
  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <div className="text-[11px] font-semibold text-emerald-700 mb-0.5">
          期待する出力
        </div>
        {column(expected, actual, "expected")}
      </div>
      <div>
        <div className="text-[11px] font-semibold text-rose-700 mb-0.5">
          あなたの出力
        </div>
        {column(actual, expected, "actual")}
      </div>
    </div>
  );
}

// 答え合わせ（出力照合）の結果を、間違いの「症状」に応じて見せる。
// error=実行できない / mismatch=動くが出力が違う / correct=一致。
function BlankFeedback({ check }: { check: BlankDiagnosis }) {
  if (check.kind === "correct") {
    return (
      <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-2.5 space-y-1.5">
        <p className="text-sm font-semibold text-emerald-800">
          🎉 出力が一致しました！
        </p>
        <p className="text-xs text-emerald-700">
          正しく動いています。▶ や 1ステップずつで、なぜこの出力になるのか動きを確かめよう。
        </p>
        {check.output.length > 0 && <OutputList lines={check.output} />}
      </div>
    );
  }

  if (check.kind === "error") {
    return (
      <div className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 space-y-1.5">
        <p className="text-sm font-semibold text-rose-800">
          ⚠ 途中でエラーになり、最後まで動きませんでした
        </p>
        <p className="text-xs text-rose-700">
          {check.line > 0 ? `${check.line}行目でエラー：` : "エラー："}
          {check.message}
        </p>
        <p className="text-xs text-rose-700 bg-rose-100/70 rounded px-2 py-1">
          最初から読み込みました。▶ や1ステップで進めながら右の
          <span className="font-semibold">変数と配列の値</span>
          を見ると、どこで・なぜエラーになるかを自分で追えます。エラーの起きた行だけでなく、
          その値を生んだ空欄も見直して、選び直してもう一度動かそう。
        </p>
      </div>
    );
  }

  // mismatch: 動くが出力が違う。期待とあなたの出力を並べ、食い違う行・要素を色分けする。
  return (
    <div className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 space-y-2">
      <p className="text-sm font-semibold text-rose-800">
        動きましたが、出力が正しくありません
      </p>
      <p className="text-xs text-rose-700">
        エラーは出ませんが、目的とちがう結果になっています。
        <span className="font-semibold">色のついた部分</span>
        が期待と食い違ったところです。配列のどの位置がズレたかを見て、どの空欄が原因か考えて選び直そう。
      </p>
      <OutputDiff expected={check.expected} actual={check.actual} />
      <p className="text-[11px] text-rose-600">
        ▶ でこの選択のまま動かして、どこで値がずれるのか確かめるのも有効です。
      </p>
    </div>
  );
}
