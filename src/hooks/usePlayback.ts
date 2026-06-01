import { useEffect } from "react";
import { useSimulatorStore } from "../store/useSimulatorStore";

// 1x のときの1ステップの基準時間(ms)
const BASE_INTERVAL = 900;

// isPlaying の間、speed に応じて自動で next() を進める。
export function usePlayback() {
  const isPlaying = useSimulatorStore((s) => s.isPlaying);
  const speed = useSimulatorStore((s) => s.speed);
  const currentStep = useSimulatorStore((s) => s.currentStep);
  const framesLength = useSimulatorStore((s) => s.frames.length);
  const next = useSimulatorStore((s) => s.next);

  useEffect(() => {
    if (!isPlaying) return;
    if (currentStep >= framesLength - 1) return;
    const id = setTimeout(() => next(), BASE_INTERVAL / speed);
    return () => clearTimeout(id);
  }, [isPlaying, speed, currentStep, framesLength, next]);
}
