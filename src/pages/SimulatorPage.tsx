import CodePanel from "../components/CodePanel";
import CodeEditor from "../components/CodeEditor";
import BlankCodeView from "../components/BlankCodeView";
import VariablePanel from "../components/VariablePanel";
import ArrayPanel from "../components/ArrayPanel";
import CalculationPanel from "../components/CalculationPanel";
import ExplanationPanel from "../components/ExplanationPanel";
import OutputPanel from "../components/OutputPanel";
import ControlPanel from "../components/ControlPanel";
import ProblemPanel from "../components/ProblemPanel";
import CurrentLinePanel from "../components/CurrentLinePanel";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePlayback } from "../hooks/usePlayback";
import { useStepKeys } from "../hooks/useStepKeys";
import { useMediaQuery, useResizablePanel } from "../hooks/useResizable";
import { useSimulatorStore } from "../store/useSimulatorStore";
import { groupSamples, isInteractiveBlanks } from "../samples";
import { parseProblemSet } from "../storage/problemSets";
import {
  deleteSave,
  getSaves,
  listSaveNames,
  saveCode,
} from "../storage/localSaves";

export default function SimulatorPage() {
  usePlayback();
  useStepKeys(); // ← → で1ステップ戻る/進む
  const loadSample = useSimulatorStore((s) => s.loadSample);
  const setSource = useSimulatorStore((s) => s.setSource);
  const source = useSimulatorStore((s) => s.source);
  const running = useSimulatorStore((s) => s.frames.length > 0);
  const catalogs = useSimulatorStore((s) => s.catalogs);
  const activeCatalogId = useSimulatorStore((s) => s.activeCatalogId);
  const setActiveCatalog = useSimulatorStore((s) => s.setActiveCatalog);
  const importSet = useSimulatorStore((s) => s.importSet);
  const removeCatalog = useSimulatorStore((s) => s.removeCatalog);
  const nextProblem = useSimulatorStore((s) => s.nextProblem);
  const prevProblem = useSimulatorStore((s) => s.prevProblem);
  const activeSample = useSimulatorStore((s) => s.activeSample);
  // 問題文・選択肢を持つプリセットを表示中か（＝問題ペインを出すか）
  const hasProblem = !!(
    activeSample &&
    (activeSample.leadText || activeSample.blanks || activeSample.explain)
  );
  // 学習コースの解説は「解説」、それ以外は「問題」としてラベル分けする
  const isLesson = !!activeSample?.explain;
  // 問題ペインを左に畳んでコードの作業領域を広げる（再表示タブで戻す）
  const [problemOpen, setProblemOpen] = useState(true);

  // 現在のカタログと、その中の問題（category ごとにまとめてプルダウンに出す）
  const activeCatalog = useMemo(
    () => catalogs.find((c) => c.id === activeCatalogId) ?? catalogs[0],
    [catalogs, activeCatalogId],
  );
  const sampleGroups = useMemo(
    () => groupSamples(activeCatalog.samples),
    [activeCatalog],
  );
  // カタログ内での現在位置（前/次ナビと「n / 総数」表示に使う）
  const problemIndex = activeSample
    ? activeCatalog.samples.findIndex((s) => s.id === activeSample.id)
    : -1;
  const problemCount = activeCatalog.samples.length;
  const canPrev = problemIndex > 0;
  const canNext = problemIndex >= 0 && problemIndex < problemCount - 1;

  // 横並び分割（問題文｜作業、コード｜状態パネル）は lg 以上でのみドラッグ幅を適用する
  const isWide = useMediaQuery("(min-width: 1024px)");
  const problemCol = useResizablePanel("split.problem", 288, {
    min: 200,
    max: 520,
    edge: "left",
  });
  const statusCol = useResizablePanel("split.status", 256, {
    min: 180,
    max: 480,
    edge: "right",
  });
  // コード｜表示 の上下分割（表示側の高さをドラッグで変える。コードは残りを使う）
  const outputRow = useResizablePanel("split.output", 148, {
    min: 88,
    max: 560,
    edge: "bottom",
  });

  // 現在編集中のコード名（プリセット名／保存名）と、保存済み一覧
  const [currentName, setCurrentName] = useState<string | null>(null);
  const [saveNames, setSaveNames] = useState<string[]>(() => listSaveNames());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const setInputRef = useRef<HTMLInputElement>(null);

  // ファイル/保存操作をまとめる「…」メニュー（ツールバーを1行に収めるため）
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handlePreset = (id: string) => {
    const sample = activeCatalog.samples.find((s) => s.id === id);
    if (!sample) return;
    loadSample(id);
    setCurrentName(sample.title);
  };

  // 前/次の問題へ移動し、現在名も追従させる
  const handleNav = (dir: 1 | -1) => {
    const idx = problemIndex + dir;
    const target = activeCatalog.samples[idx];
    if (!target) return;
    if (dir === 1) nextProblem();
    else prevProblem();
    setCurrentName(target.title);
  };

  // 問題集（JSON）ファイルを読み込んで新しいカタログとして追加し、そのカタログに切り替える
  const handleImportSet = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const set = parseProblemSet(await file.text());
      const added = importSet(set);
      setActiveCatalog(added.id);
      window.alert(
        `「${set.title}」から ${set.problems.length} 問を読み込みました。\n上のカタログ切替から選べます。`,
      );
    } catch (err) {
      window.alert(
        `問題集を読み込めませんでした:\n${err instanceof Error ? err.message : String(err)}`,
      );
    }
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
    <div className="h-screen w-full p-2 flex flex-col gap-2 overflow-hidden">
      <main className="flex-1 min-w-0 flex flex-col gap-2 overflow-hidden">
        <header className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-baseline gap-2 min-w-0 shrink">
            <h1 className="text-sm font-bold text-slate-800 whitespace-nowrap">
              疑似言語視覚化シミュレーター
            </h1>
            {currentName && (
              <span className="hidden md:inline text-xs text-slate-500 truncate">
                {currentName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 min-w-0">
            {/* カタログ切替（学習コース / 問題集） */}
            <label className="flex items-center gap-1 shrink-0 text-[11px] font-medium text-slate-400">
              教材
              <select
                value={activeCatalogId}
                onChange={(e) => setActiveCatalog(e.target.value)}
                title="学習コースと問題集を切り替える"
                className="text-xs px-1.5 py-1 rounded border border-slate-300 bg-white font-medium text-slate-800 hover:bg-slate-50 max-w-[12rem]"
              >
                {catalogs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.kind === "lesson" ? "📘" : "📚"} {c.title}
                  </option>
                ))}
              </select>
            </label>

            {/* カタログ内の問題を選ぶ */}
            <label className="flex items-center gap-1 shrink-0 text-[11px] font-medium text-slate-400">
              問題
              <select
                value={activeSample?.id ?? ""}
                onChange={(e) => {
                  if (e.target.value) handlePreset(e.target.value);
                }}
                className="text-xs px-1.5 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 max-w-[11rem]"
              >
                <option value="">問題を選ぶ…</option>
              {sampleGroups.map((g) => (
                <optgroup key={g.category} label={g.category}>
                  {g.samples.map((s) => (
                    <option key={s.id} value={s.id} title={s.description}>
                      {s.title}
                    </option>
                  ))}
                </optgroup>
              ))}
              </select>
            </label>

            {/* 前/次ナビ */}
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                onClick={() => handleNav(-1)}
                disabled={!canPrev}
                title="前の問題"
                className="text-xs px-1.5 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                ◀
              </button>
              <span className="text-xs text-slate-500 tabular-nums min-w-[2.6rem] text-center">
                {problemIndex >= 0 ? `${problemIndex + 1} / ${problemCount}` : `– / ${problemCount}`}
              </span>
              <button
                onClick={() => handleNav(1)}
                disabled={!canNext}
                title="次の問題"
                className="text-xs px-1.5 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                ▶
              </button>
            </div>

            {/* ファイル・保存操作をまとめた「…」メニュー */}
            <div className="relative shrink-0" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((v) => !v)}
                title="保存・書き出し・読み込み"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="text-sm px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 leading-none"
              >
                ⋯
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-1 z-40 w-56 rounded-lg border border-slate-200 bg-white shadow-lg py-1 text-sm"
                >
                  <MenuItem onClick={() => { handleSave(); setMenuOpen(false); }}>
                    💾 保存
                  </MenuItem>
                  <MenuItem onClick={() => { handleExport(); setMenuOpen(false); }}>
                    ⬇ 書き出し
                  </MenuItem>
                  <MenuItem onClick={() => { fileInputRef.current?.click(); setMenuOpen(false); }}>
                    ⬆ ファイル読込
                  </MenuItem>
                  <MenuItem onClick={() => { setInputRef.current?.click(); setMenuOpen(false); }}>
                    📚 問題集読込
                  </MenuItem>

                  {activeCatalog.kind === "problemset" && !activeCatalog.builtin && (
                    <>
                      <div className="my-1 border-t border-slate-100" />
                      <MenuItem
                        onClick={() => {
                          if (window.confirm(`問題集「${activeCatalog.title}」を削除しますか？`))
                            removeCatalog(activeCatalog.id);
                          setMenuOpen(false);
                        }}
                      >
                        🗑 この問題集を削除
                      </MenuItem>
                    </>
                  )}

                  <div className="my-1 border-t border-slate-100" />
                  <div className="px-3 pt-1 pb-0.5 text-xs font-medium text-slate-400">
                    保存したコード
                  </div>
                  {saveNames.length === 0 ? (
                    <div className="px-3 py-1 text-xs text-slate-400">（まだありません）</div>
                  ) : (
                    saveNames.map((name) => (
                      <div key={name} className="flex items-center">
                        <button
                          onClick={() => { handleOpen(name); setMenuOpen(false); }}
                          className="flex-1 text-left px-3 py-1 hover:bg-slate-50 truncate"
                        >
                          {name}
                          {name === currentName && (
                            <span className="ml-1 text-xs text-emerald-600">●</span>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`「${name}」を削除しますか？`)) {
                              deleteSave(name);
                              setSaveNames(listSaveNames());
                              if (currentName === name) setCurrentName(null);
                            }
                          }}
                          title="この保存コードを削除"
                          className="px-2 py-1 text-slate-400 hover:text-rose-600"
                        >
                          🗑
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* 隠しファイル入力 */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,text/plain"
              className="hidden"
              onChange={handleImport}
            />
            <input
              ref={setInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportSet}
            />
          </div>
        </header>

        {/* 問題文とコードを同時に見せるため、問題ペインをコードの横（狭い画面では上）に置く。
            横持ち(lg以上)は左右分割で各ペイン独立スクロール。縦持ちは全体を縦スクロールし、
            問題ペインは高さ制限、コードは十分な最小高さを確保して「問題＋コード」が並ぶようにする。 */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-y-auto lg:overflow-hidden">
          {hasProblem && problemOpen && (
            <>
              <div
                className="shrink-0 overflow-y-auto max-h-[34vh] lg:max-h-none"
                style={isWide ? { width: problemCol.size } : undefined}
              >
                <ProblemPanel onHide={() => setProblemOpen(false)} />
              </div>
              {/* 問題文｜作業ペイン の仕切り（ドラッグで幅を変える） */}
              <ResizeHandle onPointerDown={problemCol.onPointerDown} title="問題文の幅を変更" />
            </>
          )}

          {/* 畳んだときの再表示タブ。横持ちは左端の縦タブ、縦持ちは上部の横バー。 */}
          {hasProblem && !problemOpen && (
            <button
              onClick={() => setProblemOpen(true)}
              title={isLesson ? "解説を表示" : "問題を表示"}
              className="shrink-0 self-start lg:self-stretch w-full lg:w-9 flex lg:flex-col items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-200 transition-colors px-3 py-2 lg:px-1 lg:py-3"
            >
              <span className="text-base leading-none">{isLesson ? "📖" : "📝"}</span>
              <span className="text-xs font-bold whitespace-nowrap lg:[writing-mode:vertical-rl] lg:tracking-wider">
                {isLesson ? "解説を表示 ▶" : "問題を表示 ▶"}
              </span>
            </button>
          )}

          {running ? (
            // 実行モード: コード＋表示 ／ 状態パネル（横に余裕があれば右列、狭ければ下に積む）
            <div className="flex-1 min-h-0 min-w-0 flex flex-col lg:flex-row gap-3">
              {/* コード（できるだけ多くの行を表示）＋ 表示。仕切りのドラッグで配分を変えられる */}
              <div className="flex-1 min-w-0 min-h-0 flex flex-col">
                <section className="flex-1 min-h-[30vh] lg:min-h-0 bg-white rounded-xl border border-slate-200 p-3 flex flex-col">
                  <CodePanel />
                </section>
                {/* コード｜表示 の仕切り（ドラッグで高さを変える） */}
                <ResizeHandleRow
                  onPointerDown={outputRow.onPointerDown}
                  title="コードと表示の高さを変更"
                />
                <div
                  className="shrink-0 bg-white rounded-xl border border-slate-200 p-3 flex flex-col min-h-0"
                  style={{ height: outputRow.size }}
                >
                  <OutputPanel />
                </div>
              </div>

              {/* コード｜状態パネル の仕切り（ドラッグで幅を変える） */}
              <ResizeHandle onPointerDown={statusCol.onPointerDown} title="状態パネルの幅を変更" />

              {/* 状態パネル: 広い画面では右列、縦持ちではコードの下に流して全体スクロールで見る。
                  最上部に実行中の行を抜き出して置き、視線を右パネル内で完結させる。 */}
              <div
                className="shrink-0 min-w-0 overflow-y-auto flex flex-col gap-2 pr-1"
                style={isWide ? { width: statusCol.size } : undefined}
              >
                <div className="shrink-0 sticky top-0 z-10">
                  <CurrentLinePanel />
                </div>
                <div className="shrink-0">
                  <ExplanationPanel />
                </div>
                <div className="shrink-0 bg-white rounded-xl border border-slate-200 p-2.5">
                  <VariablePanel />
                </div>
                <div className="shrink-0 bg-white rounded-xl border border-slate-200 p-2.5 overflow-x-auto">
                  <ArrayPanel />
                </div>
                <div className="shrink-0 bg-white rounded-xl border border-slate-200 p-2.5">
                  <CalculationPanel />
                </div>
              </div>
            </div>
          ) : activeSample && isInteractiveBlanks(activeSample) ? (
            // 穴埋めモード: 左の選択肢で空欄を埋める（自由編集はしない）
            <div className="flex-1 min-h-0 min-w-0 flex">
              <BlankCodeView />
            </div>
          ) : (
            // 編集モード: エディタ＋構文入力補助（可視化パネルは出さない）
            <div className="flex-1 min-h-0 min-w-0">
              <CodeEditor />
            </div>
          )}
        </div>
      </main>

      {/* 下部: 動画プレイヤー風の再生バー */}
      <footer className="shrink-0 bg-white rounded-xl border border-slate-200 px-3 py-2">
        <ControlPanel />
      </footer>
    </div>
  );
}

// 「…」メニューの1項目
function MenuItem({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className="w-full text-left px-3 py-1.5 hover:bg-slate-50 text-slate-700"
    >
      {children}
    </button>
  );
}

// パネル間のドラッグ用の仕切り（横並びになる lg 以上でのみ表示）
function ResizeHandle({
  onPointerDown,
  title,
}: {
  onPointerDown: (e: React.PointerEvent) => void;
  title?: string;
}) {
  return (
    <div
      onPointerDown={onPointerDown}
      title={title}
      role="separator"
      aria-orientation="vertical"
      className="hidden lg:flex shrink-0 w-2 -mx-1 cursor-col-resize items-center justify-center group touch-none"
    >
      <div className="w-1 h-16 rounded-full bg-slate-300 group-hover:bg-amber-400 transition-colors" />
    </div>
  );
}

// 上下に積んだパネル間のドラッグ用の仕切り（コード｜表示）
function ResizeHandleRow({
  onPointerDown,
  title,
}: {
  onPointerDown: (e: React.PointerEvent) => void;
  title?: string;
}) {
  return (
    <div
      onPointerDown={onPointerDown}
      title={title}
      role="separator"
      aria-orientation="horizontal"
      className="shrink-0 h-3 flex cursor-row-resize items-center justify-center group touch-none"
    >
      <div className="h-1 w-16 rounded-full bg-slate-300 group-hover:bg-amber-400 transition-colors" />
    </div>
  );
}
