import { useEffect } from "react";
import { useSimulatorStore } from "../store/useSimulatorStore";

// 入力系にフォーカスがある間は矢印キーを奪わない
// （コードエディタ=contenteditable、シークバー=input[type=range]、プルダウン等）
function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

// 実行中（frames がある間）だけ、→ で1ステップ進む・← で1ステップ戻る。
// 自動再生中に押したら手動操作に切り替える（一時停止してから進む）。
export function useStepKeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (e.isComposing) return; // IME変換中の矢印キーは変換操作
      if (isTypingTarget(e.target)) return;
      const { frames, isPlaying, next, prev, pause } = useSimulatorStore.getState();
      if (frames.length === 0) return; // 実行前は何もしない
      e.preventDefault(); // ページの横スクロールを起こさない
      if (isPlaying) pause();
      if (e.key === "ArrowRight") next();
      else prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
