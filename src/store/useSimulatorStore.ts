import { create } from "zustand";
import { compile } from "../engine";
import { ExecutionFrame, PseudoError } from "../types";
import { DEFAULT_SOURCE, SAMPLES } from "../samples";

export type Speed = 0.5 | 1 | 2;

interface SimulatorState {
  source: string;
  frames: ExecutionFrame[];
  currentStep: number;
  isPlaying: boolean;
  speed: Speed;
  error: PseudoError | null;
  arrayBase: 0 | 1; // 配列の添字の始まり

  setSource: (source: string) => void;
  loadSample: (id: string) => void;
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

  setSource: (source) =>
    set({ source, isPlaying: false, frames: [], currentStep: 0, error: null }),

  loadSample: (id) => {
    const sample = SAMPLES.find((s) => s.id === id);
    if (!sample) return;
    set({
      source: sample.source,
      isPlaying: false,
      frames: [],
      currentStep: 0,
      error: null,
    });
  },

  setArrayBase: (base) =>
    set({ arrayBase: base, frames: [], currentStep: 0, isPlaying: false, error: null }),

  compileSource: () => {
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
    const { frames } = get();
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
