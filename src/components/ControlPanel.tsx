import { Speed, useSimulatorStore } from "../store/useSimulatorStore";

const SPEEDS: Speed[] = [0.5, 1, 2];

// 動画プレイヤー風の再生バー。ページ下部に横並びで置く。
export default function ControlPanel() {
  const {
    frames,
    source,
    currentStep,
    isPlaying,
    speed,
    play,
    pause,
    next,
    prev,
    reset,
    seekEnd,
    goTo,
    setSpeed,
    editSource,
  } = useSimulatorStore();

  const hasFrames = frames.length > 0;
  const atStart = currentStep <= 0;
  const atEnd = hasFrames && currentStep >= frames.length - 1;

  return (
    <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
      {/* 1ステップ戻る（進む→戻るの往復で多用。進むボタンと対で左隣に置く） */}
      <button
        onClick={prev}
        disabled={!hasFrames || atStart}
        title="1ステップ戻る（←キー）"
        className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-lg text-base font-bold text-amber-700 bg-white border-2 border-amber-400 hover:bg-amber-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <span className="text-lg leading-none">◀</span>1ステップ
      </button>

      {/* 1ステップ進める（講義で最頻出＝一番強調） */}
      <button
        onClick={next}
        disabled={atEnd}
        title="1ステップ進める（→キー）"
        className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-lg text-base font-bold text-white bg-amber-500 hover:bg-amber-600 shadow-sm ring-2 ring-amber-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:ring-0"
      >
        1ステップ<span className="text-lg leading-none">▶</span>
      </button>

      {/* 編集に戻る（実行中のみ） */}
      {hasFrames && (
        <button
          onClick={() => editSource(source)}
          className="shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
        >
          ✎ 編集に戻る
        </button>
      )}

      {/* 最初へ戻る（実行中の巻き戻し用） */}
      <IconBtn onClick={reset} disabled={!hasFrames || atStart} title="最初へ戻る">
        ⏮
      </IconBtn>

      {/* 自動実行（コンパイル＋自動再生のトグル）。再生中は停止になる */}
      <button
        onClick={isPlaying ? pause : play}
        className="shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
      >
        {isPlaying ? "⏸ 停止" : "▶ 自動実行"}
      </button>

      {/* 最後まで進める */}
      <IconBtn onClick={seekEnd} disabled={atEnd} title="最後まで進める">
        ⏭
      </IconBtn>

      {/* シークバー（残り幅いっぱいに広げる） */}
      <div className="flex items-center gap-2 flex-1 min-w-[8rem] order-last w-full sm:order-none sm:w-auto">
        <input
          type="range"
          min={0}
          max={hasFrames ? frames.length - 1 : 0}
          value={currentStep}
          disabled={!hasFrames}
          onChange={(e) => goTo(Number(e.target.value))}
          className="w-full accent-amber-500 disabled:opacity-40"
        />
        <span className="shrink-0 text-xs text-slate-500 font-mono tabular-nums w-16 text-right">
          {hasFrames ? currentStep + 1 : 0} / {hasFrames ? frames.length : 0}
        </span>
      </div>

      {/* 速度 */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-xs text-slate-500">速度</span>
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => setSpeed(s)}
            className={`text-xs px-2 py-1 rounded ${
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
  );
}

function IconBtn({
  children,
  onClick,
  disabled,
  title,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        primary
          ? "bg-slate-700 text-white hover:bg-slate-800"
          : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
      }`}
    >
      {children}
    </button>
  );
}
