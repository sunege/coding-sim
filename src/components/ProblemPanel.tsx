import { useEffect, useState } from "react";
import { useSimulatorStore } from "../store/useSimulatorStore";
import { isInteractiveBlanks } from "../samples";

// 読み込んでいる問題のリード文・選択肢・解答を表示する。
// 穴埋め（マーカーあり）は選択肢をクリックするとコードに挿入される。
// マーカーの無い従来の blanks は選択肢を一覧表示するだけ（後方互換）。
export default function ProblemPanel({ onHide }: { onHide?: () => void }) {
  const sample = useSimulatorStore((s) => s.activeSample);
  const blankSelections = useSimulatorStore((s) => s.blankSelections);
  const setBlank = useSimulatorStore((s) => s.setBlank);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);

  // 問題が変わったら答え合わせ・解答表示・ヒント表示をリセットする
  useEffect(() => {
    setChecked(false);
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
  const allCorrect =
    hasAnswers && blanks.every((b, i) => blankSelections[i] === b.answer);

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

          {/* 穴埋め（インタラクティブ）: 選択肢を選ぶとコードの【k】に挿入される */}
          {interactive && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-600">
                空欄 {filledCount} / {blanks.length} を選択済み
              </div>

              {blanks.map((b, bi) => {
                const sel = blankSelections[bi];
                const correct = checked && hasAnswers && sel === b.answer;
                // 間違いは ✗ のみ。正解は表示せず、もう一度考えてもらう
                const wrong = checked && hasAnswers && sel != null && sel !== b.answer;
                return (
                  <div
                    key={bi}
                    className={`rounded-lg border bg-white p-2 ${
                      correct
                        ? "border-emerald-300"
                        : wrong
                          ? "border-rose-300"
                          : "border-slate-200"
                    }`}
                  >
                    <div className="text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
                      <span className="inline-flex items-center justify-center rounded bg-amber-100 text-amber-700 border border-amber-300 px-1 font-mono">
                        【{bi + 1}】
                      </span>
                      <span className="truncate">{b.label}</span>
                      {correct && <span className="text-emerald-600">✓</span>}
                      {wrong && <span className="text-rose-600">✗ もう一度</span>}
                    </div>
                    <div className="space-y-1">
                      {b.options.map((opt, oi) => {
                        const isSel = sel === oi;
                        const selWrong = wrong && isSel; // 選んだのが不正解のときだけ赤くする
                        return (
                          <button
                            key={oi}
                            onClick={() => setBlank(bi, oi)}
                            className={`w-full text-left text-sm rounded px-2 py-1 border transition-colors font-mono ${
                              selWrong
                                ? "border-rose-300 bg-rose-50 text-rose-900"
                                : isSel
                                  ? "border-amber-400 bg-amber-100 text-slate-900"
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

              {checked && (
                <p
                  className={`text-sm font-semibold rounded px-2 py-1 border ${
                    allCorrect
                      ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                      : "text-rose-800 bg-rose-50 border-rose-200"
                  }`}
                >
                  {allCorrect
                    ? "🎉 全問正解！実行して確かめよう"
                    : "✗ の空欄をもう一度考えて選び直そう"}
                </p>
              )}

              {allFilled && hasAnswers && (
                <button
                  onClick={() => setChecked(true)}
                  className="w-full px-3 py-1.5 rounded border border-emerald-300 bg-white text-emerald-700 font-medium hover:bg-emerald-50"
                >
                  答え合わせ
                </button>
              )}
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
