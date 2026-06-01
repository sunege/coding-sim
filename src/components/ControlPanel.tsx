import { Speed, useSimulatorStore } from "../store/useSimulatorStore";

const SPEEDS: Speed[] = [0.5, 1, 2];

export default function ControlPanel() {
  const {
    frames,
    currentStep,
    isPlaying,
    speed,
    compileSource,
    play,
    pause,
    next,
    prev,
    reset,
    seekEnd,
    goTo,
    setSpeed,
  } = useSimulatorStore();

  const hasFrames = frames.length > 0;
  const atStart = currentStep <= 0;
  const atEnd = hasFrames && currentStep >= frames.length - 1;

  return (
    <div className="flex flex-col gap-3 h-full">
      <h2 className="text-sm font-bold text-slate-600">操作</h2>

      <Btn primary onClick={compileSource}>
        ▶ 実行
      </Btn>
      {isPlaying ? (
        <Btn onClick={pause}>⏸ 停止</Btn>
      ) : (
        <Btn onClick={play} disabled={atEnd}>
          ⏵ 自動再生
        </Btn>
      )}

      <div>
        <span className="text-xs text-slate-500">速度</span>
        <div className="flex gap-1 mt-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              className={`flex-1 text-xs py-1 rounded ${
                speed === s
                  ? "bg-slate-700 text-white"
                  : "bg-slate-200 text-slate-600 hover:bg-slate-300"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200" />

      <span className="text-xs text-slate-500 -mb-1">ステップ送り</span>
      <div className="grid grid-cols-2 gap-2">
        <Btn onClick={reset} disabled={!hasFrames || atStart}>
          ⏮ 最初
        </Btn>
        <Btn onClick={seekEnd} disabled={!hasFrames || atEnd}>
          最後 ⏭
        </Btn>
        <Btn onClick={prev} disabled={!hasFrames || atStart}>
          ← 前へ
        </Btn>
        <Btn onClick={next} disabled={atEnd}>
          次へ →
        </Btn>
      </div>

      {hasFrames && (
        <div className="mt-auto pt-2">
          <input
            type="range"
            min={0}
            max={frames.length - 1}
            value={currentStep}
            onChange={(e) => goTo(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
          <div className="text-xs text-slate-500 font-mono text-center mt-1">
            {currentStep + 1} / {frames.length}
          </div>
        </div>
      )}
    </div>
  );
}

function Btn({
  children,
  onClick,
  disabled,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        primary
          ? "bg-amber-500 text-white hover:bg-amber-600"
          : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}
