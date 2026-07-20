import { create } from "zustand";
import { compile } from "../engine";
import { ExecutionFrame, PseudoError } from "../types";
import {
  BUILTIN_CATALOGS,
  Catalog,
  DEFAULT_SOURCE,
  isInteractiveBlanks,
  ProblemSet,
  resolveBlanks,
  Sample,
} from "../samples";
import {
  addImportedSet,
  getImportedCatalogs,
  removeImportedCatalog,
} from "../storage/problemSets";

export type Speed = 0.5 | 1 | 2;

// 同梱カタログ＋読み込んだ問題集カタログを結合して返す
function buildCatalogs(): Catalog[] {
  return [...BUILTIN_CATALOGS, ...getImportedCatalogs()];
}

interface SimulatorState {
  source: string;
  frames: ExecutionFrame[];
  currentStep: number;
  isPlaying: boolean;
  speed: Speed;
  error: PseudoError | null;
  arrayBase: 0 | 1; // 配列の添字の始まり
  activeSample: Sample | null; // 現在読み込んでいる問題（リード文・選択肢の表示に使う）
  blankSelections: (number | null)[]; // 穴埋めの各空欄で選んだ選択肢（null=未選択）
  catalogs: Catalog[]; // 学習コース・特別講座・読み込んだ問題集（切替単位）
  activeCatalogId: string; // 現在選んでいるカタログ

  setSource: (source: string) => void; // 外部の別コードを読み込む（問題表示は解除）
  editSource: (source: string) => void; // 表示中の問題のコードを編集する（問題表示は保持）
  loadSample: (id: string) => void;
  setBlank: (index: number, option: number) => void; // 穴埋めの空欄に選択肢を挿入する
  setActiveCatalog: (id: string) => void; // カタログを切り替え、先頭の問題を読み込む
  nextProblem: () => void; // 同じカタログ内で次の問題へ
  prevProblem: () => void; // 同じカタログ内で前の問題へ
  stepProblem: (dir: 1 | -1) => void; // ナビの共通処理
  importSet: (set: ProblemSet) => Catalog; // 問題集を1カタログとして取り込む
  removeCatalog: (id: string) => void; // 読み込んだ問題集を削除
  setArrayBase: (base: 0 | 1) => void;
  compileSource: () => boolean; // 実行（コンパイル）。成功で true。自動再生はしない
  play: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  reset: () => void; // 最初へ
  seekEnd: () => void; // 最後へ
  goTo: (step: number) => void;
  setSpeed: (speed: Speed) => void;
}

export const useSimulatorStore = create<SimulatorState>((set, get) => ({
  source: DEFAULT_SOURCE,
  frames: [],
  currentStep: 0,
  isPlaying: false,
  speed: 1,
  error: null,
  arrayBase: 0,
  activeSample: null,
  blankSelections: [],
  catalogs: buildCatalogs(),
  activeCatalogId: BUILTIN_CATALOGS[0].id,

  // 別のコードを読み込む（ファイル・保存コード等）。表示中の問題は解除する
  setSource: (source) =>
    set({
      source,
      isPlaying: false,
      frames: [],
      currentStep: 0,
      error: null,
      activeSample: null,
      blankSelections: [],
    }),

  // 表示中の問題のコードを編集/実行に戻す。問題文は表示したまま（解いている最中のため）
  editSource: (source) =>
    set({ source, isPlaying: false, frames: [], currentStep: 0, error: null }),

  loadSample: (id) => {
    // どのカタログの問題でも id で引けるようにする。所属カタログもアクティブにする。
    let sample: Sample | undefined;
    let catalogId = get().activeCatalogId;
    for (const c of get().catalogs) {
      const found = c.samples.find((s) => s.id === id);
      if (found) {
        sample = found;
        catalogId = c.id;
        break;
      }
    }
    if (!sample) return;
    // 穴埋め（マーカーあり）なら全空欄を未選択で始める。source はマーカーのまま表示。
    const interactive = isInteractiveBlanks(sample);
    set({
      source: sample.source,
      // プリセットの想定する添字基準に合わせる（未指定の従来プリセットは 0 基準で書かれている）
      arrayBase: sample.arrayBase ?? 0,
      activeSample: sample,
      blankSelections: interactive
        ? new Array(sample.blanks!.length).fill(null)
        : [],
      activeCatalogId: catalogId,
      isPlaying: false,
      frames: [],
      currentStep: 0,
      error: null,
    });
  },

  setBlank: (index, option) => {
    const { activeSample, blankSelections } = get();
    if (!activeSample?.blanks) return;
    const selections = blankSelections.slice();
    selections[index] = option;
    // 選んだ選択肢を差し込んだソースを作る（未選択の空欄はマーカーのまま）
    const source = resolveBlanks(activeSample.source, activeSample.blanks, selections);
    set({
      blankSelections: selections,
      source,
      isPlaying: false,
      frames: [],
      currentStep: 0,
      error: null,
    });
  },

  setActiveCatalog: (id) => {
    const catalog = get().catalogs.find((c) => c.id === id);
    if (!catalog) return;
    set({ activeCatalogId: id });
    // 切り替えたカタログの先頭問題を読み込む（すぐ内容が見えるように）
    if (catalog.samples.length > 0) get().loadSample(catalog.samples[0].id);
  },

  nextProblem: () => get().stepProblem(1),
  prevProblem: () => get().stepProblem(-1),

  stepProblem: (dir) => {
    const state = get();
    const catalog = state.catalogs.find((c) => c.id === state.activeCatalogId);
    if (!catalog || catalog.samples.length === 0) return;
    // 現在位置。未読込（activeSample が別カタログ/未設定）なら端から始める
    const cur = state.activeSample
      ? catalog.samples.findIndex((s) => s.id === state.activeSample!.id)
      : -1;
    let idx: number;
    if (cur === -1) idx = dir === 1 ? 0 : catalog.samples.length - 1;
    else idx = Math.min(catalog.samples.length - 1, Math.max(0, cur + dir));
    get().loadSample(catalog.samples[idx].id);
  },

  importSet: (setData) => {
    const { catalogs, added } = addImportedSet(setData);
    set({ catalogs: [...BUILTIN_CATALOGS, ...catalogs] });
    return added;
  },

  removeCatalog: (id) => {
    const remaining = removeImportedCatalog(id);
    const catalogs = [...BUILTIN_CATALOGS, ...remaining];
    const state = get();
    const patch: Partial<SimulatorState> = { catalogs };
    // 消したカタログを表示中なら学習コースへ戻す
    if (state.activeCatalogId === id) patch.activeCatalogId = BUILTIN_CATALOGS[0].id;
    set(patch);
  },

  setArrayBase: (base) =>
    set({ arrayBase: base, frames: [], currentStep: 0, isPlaying: false, error: null }),

  compileSource: () => {
    const { activeSample, blankSelections } = get();
    // 穴埋めは全空欄を埋めるまで実行しない（(a) 実行を無効化して促す）
    if (
      activeSample &&
      isInteractiveBlanks(activeSample) &&
      blankSelections.some((s) => s == null)
    ) {
      set({
        error: { line: 0, message: "空欄をすべて埋めてから実行してください" },
        frames: [],
        currentStep: 0,
        isPlaying: false,
      });
      return false;
    }
    const result = compile(get().source, get().arrayBase);
    if (result.error) {
      set({ error: result.error, frames: [], currentStep: 0, isPlaying: false });
      return false;
    }
    // 読み込むだけ。最初のフレーム(プログラム開始)で停止しておく
    set({ frames: result.frames, currentStep: 0, error: null, isPlaying: false });
    return true;
  },

  play: () => {
    let { frames } = get();
    if (frames.length === 0) {
      if (!get().compileSource()) return;
      frames = get().frames;
    }
    if (frames.length <= 1) return;
    // 末尾にいる場合は最初から再生
    if (get().currentStep >= frames.length - 1) set({ currentStep: 0 });
    set({ isPlaying: true });
  },

  pause: () => set({ isPlaying: false }),

  next: () => {
    let { frames } = get();
    if (frames.length === 0) {
      if (!get().compileSource()) return; // 未実行なら実行して開始フレームを表示
      return;
    }
    const { currentStep } = get();
    if (currentStep < frames.length - 1) set({ currentStep: currentStep + 1 });
    else set({ isPlaying: false });
  },

  prev: () => {
    const { currentStep } = get();
    if (currentStep > 0) set({ currentStep: currentStep - 1, isPlaying: false });
  },

  reset: () => set({ currentStep: 0, isPlaying: false }),

  seekEnd: () => {
    let { frames } = get();
    if (frames.length === 0) {
      if (!get().compileSource()) return; // 未実行なら実行してから末尾へ
      frames = get().frames;
    }
    if (frames.length > 0)
      set({ currentStep: frames.length - 1, isPlaying: false });
  },

  goTo: (step) => {
    const { frames } = get();
    const clamped = Math.max(0, Math.min(step, frames.length - 1));
    set({ currentStep: clamped, isPlaying: false });
  },

  setSpeed: (speed) => set({ speed }),
}));
