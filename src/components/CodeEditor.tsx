import { useEffect, useRef } from "react";
import { useSimulatorStore } from "../store/useSimulatorStore";
import ArrayBaseToggle from "./ArrayBaseToggle";

// 入力補助テンプレート。placeholder の部分を挿入後に選択状態にして上書き入力できるようにする。
interface Template {
  label: string;
  lines: string[];
  placeholder: string;
}

// 条件分岐のテンプレート
const CONDITION_TEMPLATES: Template[] = [
  { label: "もし〜ならば(if)", lines: ["もし 条件 ならば:", "  処理"], placeholder: "条件" },
  {
    label: "そうでなくもし(else if)",
    lines: ["そうでなくもし 条件 ならば:", "  処理"],
    placeholder: "条件",
  },
  { label: "そうでなければ(else)", lines: ["そうでなければ:", "  処理"], placeholder: "処理" },
];

// 繰り返し処理のテンプレート
const LOOP_TEMPLATES: Template[] = [
  {
    label: "回数繰り返し(for)",
    lines: ["変数 を 1 から 5 まで 1 ずつ増やしながら繰り返す:", "  処理"],
    placeholder: "変数",
  },
  {
    label: "条件繰り返し(while)",
    lines: ["条件 の間繰り返す:", "  処理"],
    placeholder: "条件",
  },
];

// 組み込み関数のプリセット。式の途中に挿入する（カーソル位置にインライン挿入）。
interface FunctionPreset {
  label: string;
  snippet: string;
  placeholder: string;
  desc: string; // マウスホバーで表示する説明
}

const FUNCTION_PRESETS: FunctionPreset[] = [
  {
    label: "要素数",
    snippet: "要素数(配列)",
    placeholder: "配列",
    desc: "配列の要素数（長さ）を返します。例: 要素数(A)",
  },
  {
    label: "最大値",
    snippet: "最大値(a, b)",
    placeholder: "a",
    desc: "a と b のうち大きい方の値を返します。例: 最大値(x, y)",
  },
  {
    label: "最小値",
    snippet: "最小値(a, b)",
    placeholder: "a",
    desc: "a と b のうち小さい方の値を返します。例: 最小値(x, y)",
  },
  {
    label: "乱数",
    snippet: "乱数(a, b)",
    placeholder: "a",
    desc: "a 以上 b 以下の整数をランダムに1つ返します。例: 乱数(1, 6)",
  },
  {
    label: "表示する",
    snippet: "表示する(値)",
    placeholder: "値",
    desc: "値や文字列を画面に表示します。例: 表示する(\"合計\", x)",
  },
];

// 文字列・コメントの外側でのみ * → ×, / → ÷ に変換する
function convertOperators(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\n") {
      inString = false;
      out += ch;
      continue;
    }
    if (inString) {
      out += ch;
      if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === "#") {
      // 行コメントは行末までそのまま
      const nl = text.indexOf("\n", i);
      const end = nl === -1 ? text.length : nl;
      out += text.slice(i, end);
      i = end - 1;
      continue;
    }
    if (ch === "*") out += "×";
    else if (ch === "/") out += "÷";
    else out += ch;
  }
  return out;
}

const leadingWhitespace = (s: string) => (s.match(/^[ \t　]*/) || [""])[0];

const BUTTON_COLORS = {
  sky: "bg-sky-100 text-sky-800 hover:bg-sky-200 border-sky-200",
  emerald: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border-emerald-200",
  violet: "bg-violet-100 text-violet-800 hover:bg-violet-200 border-violet-200",
};

// 入力補助ボタン。ホバーで挿入されるコード（と説明）を即座に表示する。
function HelpButton({
  label,
  color,
  code,
  desc,
  align = "left",
  onClick,
}: {
  label: string;
  color: keyof typeof BUTTON_COLORS;
  code: string;
  desc?: string;
  align?: "left" | "right"; // ヒントの展開方向（画面端で見切れないよう調整）
  onClick: () => void;
}) {
  return (
    <span className="relative group inline-block">
      <button
        onClick={onClick}
        className={`text-sm px-3 py-1.5 rounded-lg border ${BUTTON_COLORS[color]}`}
      >
        {label}
      </button>
      <span
        className={`pointer-events-none absolute ${
          align === "right" ? "right-0" : "left-0"
        } bottom-full mb-1 hidden group-hover:block z-30 w-max max-w-xs rounded bg-slate-800 text-white shadow-lg p-2`}
      >
        <span className="block font-mono text-xs whitespace-pre-wrap break-words leading-relaxed">
          {code}
        </span>
        {desc && <span className="block mt-1 text-xs text-slate-300">{desc}</span>}
      </span>
    </span>
  );
}

export default function CodeEditor() {
  const source = useSimulatorStore((s) => s.source);
  const editSource = useSimulatorStore((s) => s.editSource);
  const error = useSimulatorStore((s) => s.error);
  const ref = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const pendingSel = useRef<[number, number] | null>(null);

  const lineCount = source.split("\n").length;

  // テキストエリアの縦スクロールに行番号ガターを追従させる
  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (gutterRef.current) gutterRef.current.scrollTop = e.currentTarget.scrollTop;
  };

  // プログラム的な編集後にカーソル位置・選択範囲を復元する
  useEffect(() => {
    if (pendingSel.current && ref.current) {
      const [s, e] = pendingSel.current;
      ref.current.focus();
      ref.current.setSelectionRange(s, e);
      pendingSel.current = null;
    }
  });

  const applyEdit = (value: string, selStart: number, selEnd: number) => {
    pendingSel.current = [selStart, selEnd];
    editSource(value);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { value, selectionStart, selectionEnd } = e.target;
    const converted = convertOperators(value);
    // * → ×, / → ÷ は同じ長さなので、変換した場合だけカーソル位置を維持する
    if (converted !== value) {
      pendingSel.current = [selectionStart, selectionEnd];
    }
    editSource(converted);
  };

  // カーソル位置にテキストを挿入する。execCommand を使うことで通常のタイプ入力と
  // 同じ扱いになり、ブラウザ標準のキャレット追従スクロールと undo が効く。
  const insertAtCursor = (text: string) => {
    const ta = ref.current;
    if (!ta) return;
    ta.focus();
    const ok = document.execCommand("insertText", false, text);
    if (!ok) {
      // 非対応ブラウザ向けフォールバック
      const { selectionStart, selectionEnd, value } = ta;
      const caret = selectionStart + text.length;
      applyEdit(value.slice(0, selectionStart) + text + value.slice(selectionEnd), caret, caret);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // 日本語入力(IME)の変換確定中は介入しない
    if (e.nativeEvent.isComposing) return;
    const ta = e.currentTarget;
    const { selectionStart, value } = ta;

    if (e.key === "Enter") {
      e.preventDefault();
      const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
      const before = value.slice(lineStart, selectionStart);
      let indent = leadingWhitespace(before);
      if (before.trimEnd().endsWith(":")) indent += "  "; // ブロックは1段深く
      insertAtCursor("\n" + indent);
    } else if (e.key === "Tab") {
      e.preventDefault();
      insertAtCursor("  ");
    }
  };

  const insertTemplate = (t: Template) => {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart, value } = ta;
    const lineStart = value.lastIndexOf("\n", selectionStart - 1) + 1;
    let lineEnd = value.indexOf("\n", selectionStart);
    if (lineEnd === -1) lineEnd = value.length;
    const curLine = value.slice(lineStart, lineEnd);
    const baseIndent = leadingWhitespace(curLine);
    const block = t.lines.map((l) => baseIndent + l).join("\n");

    let newValue: string;
    let caretBase: number;
    if (curLine.trim() === "") {
      // 空行ならその行を置き換える
      newValue = value.slice(0, lineStart) + block + value.slice(lineEnd);
      caretBase = lineStart;
    } else {
      // 内容がある行なら、その下に挿入する
      newValue = value.slice(0, lineEnd) + "\n" + block + value.slice(lineEnd);
      caretBase = lineEnd + 1;
    }
    const idx = block.indexOf(t.placeholder);
    const selS = caretBase + (idx >= 0 ? idx : 0);
    const selE = idx >= 0 ? selS + t.placeholder.length : selS;
    applyEdit(newValue, selS, selE);
  };

  // 関数などをカーソル位置にそのまま挿入する（式の途中で使う）
  const insertInline = (snippet: string, placeholder: string) => {
    const ta = ref.current;
    if (!ta) return;
    const { selectionStart, selectionEnd, value } = ta;
    const newValue = value.slice(0, selectionStart) + snippet + value.slice(selectionEnd);
    const idx = snippet.indexOf(placeholder);
    const selS = selectionStart + (idx >= 0 ? idx : snippet.length);
    const selE = idx >= 0 ? selS + placeholder.length : selS;
    applyEdit(newValue, selS, selE);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-3 h-full min-h-0">
      {/* エディタ（できるだけ広く） */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex-1 min-w-0 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-slate-600">コード（編集中）</h2>
          <ArrayBaseToggle />
        </div>
        {error && (
          <div className="mb-2 rounded bg-red-50 border border-red-300 px-2 py-1 text-sm text-red-800">
            {error.line > 0 ? `${error.line}行目: ` : ""}
            {error.message}
          </div>
        )}
        <div className="flex-1 flex min-h-0 bg-slate-900 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-amber-400">
          <div
            ref={gutterRef}
            className="overflow-hidden py-3 pl-3 pr-2 text-right font-mono text-sm text-slate-500 select-none bg-slate-800/60"
            aria-hidden
          >
            {Array.from({ length: lineCount }, (_, i) => (
              <div key={i} className="leading-5">
                {i + 1}
              </div>
            ))}
          </div>
          <textarea
            ref={ref}
            wrap="off"
            className="font-mono text-sm leading-5 bg-transparent text-slate-100 py-3 px-3 flex-1 resize-none outline-none whitespace-pre"
            spellCheck={false}
            value={source}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onScroll={syncScroll}
          />
        </div>
      </div>

      {/* 入力補助（右列。狭い画面ではエディタの下） */}
      <aside className="bg-white rounded-xl border border-slate-200 p-3 shrink-0 lg:w-72">
        <h2 className="text-sm font-bold text-slate-600 mb-2">
          構文の入力補助
          <span className="block font-normal text-xs text-slate-400 mt-0.5">
            ボタンにマウスを乗せると挿入されるコードが表示されます
          </span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-x-4 gap-y-3">
          <div>
            <h3 className="text-xs font-bold text-slate-500 mb-1">条件分岐</h3>
            <div className="flex flex-wrap gap-2">
              {CONDITION_TEMPLATES.map((t) => (
                <HelpButton
                  key={t.label}
                  label={t.label}
                  color="sky"
                  code={t.lines.join("\n")}
                  align="right"
                  onClick={() => insertTemplate(t)}
                />
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 mb-1">繰り返し処理</h3>
            <div className="flex flex-wrap gap-2">
              {LOOP_TEMPLATES.map((t) => (
                <HelpButton
                  key={t.label}
                  label={t.label}
                  color="emerald"
                  code={t.lines.join("\n")}
                  align="right"
                  onClick={() => insertTemplate(t)}
                />
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-500 mb-1">関数</h3>
            <div className="flex flex-wrap gap-2">
              {FUNCTION_PRESETS.map((f) => (
                <HelpButton
                  key={f.label}
                  label={`ƒ ${f.label}`}
                  color="violet"
                  code={f.snippet}
                  desc={f.desc}
                  align="right"
                  onClick={() => insertInline(f.snippet, f.placeholder)}
                />
              ))}
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          選択された「条件」などの部分はそのまま上書き入力できます。改行すると自動で字下げされ、
          <code className="font-mono">*</code> は <code className="font-mono">×</code>、
          <code className="font-mono">/</code> は <code className="font-mono">÷</code> に自動変換されます。
        </p>
      </aside>
    </div>
  );
}
