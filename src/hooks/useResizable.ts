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
  // "left": パネルが左（ドラッグを右へ動かすと広がる）／"right": パネルが右（左へ動かすと広がる）
  edge: "left" | "right";
}

// ドラッグでパネル幅(px)を変える。幅は localStorage に保存して次回も引き継ぐ。
export function useResizablePanel(
  storageKey: string,
  initial: number,
  { min, max, edge }: ResizeOptions,
) {
  const [width, setWidth] = useState<number>(() => {
    if (typeof window === "undefined") return initial;
    const saved = Number(window.localStorage.getItem(storageKey));
    return saved && !Number.isNaN(saved) ? Math.min(max, Math.max(min, saved)) : initial;
  });
  const start = useRef<{ x: number; w: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    start.current = { x: e.clientX, w: width };

    const onMove = (ev: PointerEvent) => {
      if (!start.current) return;
      const delta = ev.clientX - start.current.x;
      const signed = edge === "left" ? delta : -delta;
      setWidth(Math.min(max, Math.max(min, start.current.w + signed)));
    };
    const onUp = () => {
      start.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      // 確定した幅を保存
      setWidth((w) => {
        window.localStorage.setItem(storageKey, String(w));
        return w;
      });
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    // ドラッグ中はページ全体でリサイズカーソル＋選択抑止
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  return { width, onPointerDown };
}
