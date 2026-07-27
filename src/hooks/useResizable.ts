import { useEffect, useRef, useState } from "react";

// メディアクエリの一致状態を購読する（横並び分割は lg 以上でのみ有効にするため）
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [query]);
  return matches;
}

interface ResizeOptions {
  min: number;
  max: number;
  // 仕切りに対してパネルがどちら側にあるか。
  // 横方向 "left": パネルが左（ドラッグを右へ動かすと広がる）／"right": パネルが右（左へ動かすと広がる）
  // 縦方向 "top": パネルが上（下へ動かすと広がる）／"bottom": パネルが下（上へ動かすと広がる）
  edge: "left" | "right" | "top" | "bottom";
}

// ドラッグでパネルの幅／高さ(px)を変える。サイズは localStorage に保存して次回も引き継ぐ。
export function useResizablePanel(
  storageKey: string,
  initial: number,
  { min, max, edge }: ResizeOptions,
) {
  const [size, setSize] = useState<number>(() => {
    if (typeof window === "undefined") return initial;
    const saved = Number(window.localStorage.getItem(storageKey));
    return saved && !Number.isNaN(saved) ? Math.min(max, Math.max(min, saved)) : initial;
  });
  const start = useRef<{ pos: number; size: number } | null>(null);
  const vertical = edge === "top" || edge === "bottom";

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    start.current = { pos: vertical ? e.clientY : e.clientX, size };

    const onMove = (ev: PointerEvent) => {
      if (!start.current) return;
      const delta = (vertical ? ev.clientY : ev.clientX) - start.current.pos;
      // パネルが仕切りの手前側（left/top）ならドラッグ方向とサイズ変化が同符号
      const signed = edge === "left" || edge === "top" ? delta : -delta;
      setSize(Math.min(max, Math.max(min, start.current.size + signed)));
    };
    const onUp = () => {
      start.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      // 確定したサイズを保存
      setSize((s) => {
        window.localStorage.setItem(storageKey, String(s));
        return s;
      });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    // ドラッグ中はページ全体でリサイズカーソル＋選択抑止
    document.body.style.cursor = vertical ? "row-resize" : "col-resize";
    document.body.style.userSelect = "none";
  };

  return { size, onPointerDown };
}
