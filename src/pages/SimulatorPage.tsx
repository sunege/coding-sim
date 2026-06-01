import CodePanel from "../components/CodePanel";
import CodeEditor from "../components/CodeEditor";
import VariablePanel from "../components/VariablePanel";
import ArrayPanel from "../components/ArrayPanel";
import CalculationPanel from "../components/CalculationPanel";
import ExplanationPanel from "../components/ExplanationPanel";
import OutputPanel from "../components/OutputPanel";
import ControlPanel from "../components/ControlPanel";
import { useRef, useState } from "react";
import { usePlayback } from "../hooks/usePlayback";
import { useSimulatorStore } from "../store/useSimulatorStore";
import { SAMPLE_GROUPS, SAMPLES } from "../samples";
import {
  deleteSave,
  getSaves,
  listSaveNames,
  saveCode,
} from "../storage/localSaves";

export default function SimulatorPage() {
  usePlayback();
  const loadSample = useSimulatorStore((s) => s.loadSample);
  const setSource = useSimulatorStore((s) => s.setSource);
  const source = useSimulatorStore((s) => s.source);
  const running = useSimulatorStore((s) => s.frames.length > 0);

  // 現在編集中のコード名（プリセット名／保存名）と、保存済み一覧
  const [currentName, setCurrentName] = useState<string | null>(null);
  const [saveNames, setSaveNames] = useState<string[]>(() => listSaveNames());
  const isSavedName = currentName !== null && saveNames.includes(currentName);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePreset = (id: string) => {
    const sample = SAMPLES.find((s) => s.id === id);
    if (!sample) return;
    loadSample(id);
    setCurrentName(sample.title);
  };

  const handleSave = () => {
    const name = window.prompt("保存する名前を入力してください", currentName ?? "マイコード");
    if (!name) return;
    saveCode(name, source);
    setSaveNames(listSaveNames());
    setCurrentName(name);
  };

  const handleOpen = (name: string) => {
    const saves = getSaves();
    if (!(name in saves)) return;
    setSource(saves[name]); // 編集モードに戻り、保存したコードを読み込む
    setCurrentName(name);
  };

  const handleDelete = () => {
    if (!isSavedName || !currentName) return;
    if (!window.confirm(`「${currentName}」を削除しますか？`)) return;
    deleteSave(currentName);
    setSaveNames(listSaveNames());
    setCurrentName(null);
  };

  // ファイルとして書き出す（ダウンロード）
  const handleExport = () => {
    const base = (currentName ?? "コード").replace(/[\\/:*?"<>|]/g, "_");
    const blob = new Blob([source], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${base}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ファイルから読み込む（アップロード）
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 同じファイルを続けて選べるようにリセット
    if (!file) return;
    const text = await file.text();
    setSource(text); // 編集モードに戻して読み込む
    setCurrentName(file.name.replace(/\.txt$/i, ""));
  };

  return (
    <div className="h-screen w-full p-3 flex gap-3 overflow-hidden">
      {/* 左: 実行・再生コントロール（縦長） */}
      <aside className="w-52 shrink-0 bg-white rounded-xl border border-slate-200 p-4">
        <ControlPanel />
      </aside>

      {/* 右: コンテンツ */}
      <main className="flex-1 min-w-0 flex flex-col gap-3 overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-baseline gap-3 min-w-0">
            <h1 className="text-lg font-bold text-slate-800">
              疑似言語視覚化シミュレーター
            </h1>
            {currentName && (
              <span className="text-xs text-slate-500 truncate">
                現在: <span className="font-medium text-slate-700">{currentName}</span>
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) handlePreset(e.target.value);
              }}
              className="text-sm px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              <option value="">プリセットを選ぶ…</option>
              {SAMPLE_GROUPS.map((g) => (
                <optgroup key={g.category} label={g.category}>
                  {g.samples.map((s) => (
                    <option key={s.id} value={s.id} title={s.description}>
                      {s.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <button
              onClick={handleSave}
              className="text-sm px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              💾 保存
            </button>

            <button
              onClick={handleExport}
              title="コードをファイルに書き出す"
              className="text-sm px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              ⬇ 書き出し
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              title="ファイルからコードを読み込む"
              className="text-sm px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              ⬆ ファイル読込
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,text/plain"
              className="hidden"
              onChange={handleImport}
            />

            <select
              value=""
              onChange={(e) => {
                if (e.target.value) handleOpen(e.target.value);
              }}
              disabled={saveNames.length === 0}
              className="text-sm px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <option value="">保存したコードを開く…</option>
              {saveNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <button
              onClick={handleDelete}
              disabled={!isSavedName}
              title="表示中の保存コードを削除"
              className="text-sm px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              🗑
            </button>
          </div>
        </header>

        {running ? (
          // 実行モード: 左=コード＋表示（縦いっぱい）／右=状態パネル（縦スクロール）
          <div className="flex-1 min-h-0 flex gap-3">
            {/* 左: コード（できるだけ多くの行を表示）＋ 表示 */}
            <div className="flex-1 min-w-0 flex flex-col gap-3">
              <section className="flex-1 min-h-0 bg-white rounded-xl border border-slate-200 p-3 flex flex-col">
                <CodePanel />
              </section>
              <div className="shrink-0 bg-white rounded-xl border border-slate-200 p-3">
                <OutputPanel />
              </div>
            </div>

            {/* 右: 状態パネル */}
            <div className="flex-1 min-w-0 overflow-y-auto flex flex-col gap-3 pr-1">
              <div className="shrink-0">
                <ExplanationPanel />
              </div>
              <div className="shrink-0 bg-white rounded-xl border border-slate-200 p-3">
                <VariablePanel />
              </div>
              <div className="shrink-0 bg-white rounded-xl border border-slate-200 p-3 overflow-x-auto">
                <ArrayPanel />
              </div>
              <div className="shrink-0 bg-white rounded-xl border border-slate-200 p-3">
                <CalculationPanel />
              </div>
            </div>
          </div>
        ) : (
          // 編集モード: エディタ＋構文入力補助（可視化パネルは出さない）
          <div className="flex-1 min-h-0">
            <CodeEditor />
          </div>
        )}
      </main>
    </div>
  );
}
