// 擬似言語で扱う値の型（整数・文字列・配列。入れ子で2次元配列も表す）
export type Value = number | string | Value[];

// UIが再生する実行履歴の1ステップ
export interface ExecutionFrame {
  step: number; // 0始まりの通し番号
  currentLine: number; // 実行した行（1始まり）
  variables: Record<string, Value>; // そのステップ終了時点の変数スナップショット
  arrays: Record<string, Value[]>; // そのステップ終了時点の配列スナップショット
  output: string[]; // 表示する() の累積出力
  message: string; // 自動生成の説明文（要件 §13）
  animation?: AnimationEvent; // パネルが演出に使うイベント（要件 §8, §16）
}

export type AnimationEvent =
  | {
      type: "VariableAssignment";
      name: string;
      value: Value;
      from?: string;
      refVars?: string[];
      refCells?: RefCell[];
      refArrays?: string[];
    }
  | { type: "VariableRead"; name: string }
  // 代入先を示す段階（まだ値は変わっていない）。参照元も青で表示し続ける
  | {
      type: "AssignTarget";
      name: string;
      isNew: boolean;
      refVars?: string[];
      refCells?: RefCell[];
      refArrays?: string[];
    }
  | {
      type: "ArrayAssignTarget";
      name: string;
      indices: number[];
      refVars?: string[];
      refCells?: RefCell[];
      refArrays?: string[];
    }
  | {
      type: "ArrayRead";
      name: string;
      indices: number[];
      refVars?: string[]; // 添字に使った変数（青）
      refCells?: RefCell[];
      refArrays?: string[];
    }
  | {
      type: "ArrayWrite";
      name: string;
      indices: number[];
      value: Value;
      refVars?: string[];
      refCells?: RefCell[];
      refArrays?: string[];
    }
  // 条件の判定（比較・論理式）。式 → 値を入れた式 → 真偽 を見せる
  | {
      type: "Comparison";
      expr: string;
      substituted: string;
      result: boolean;
      span?: Span;
      refVars?: string[];
      refCells?: RefCell[];
      refArrays?: string[];
    }
  | { type: "Output"; text: string; refVars?: string[]; refCells?: RefCell[]; refArrays?: string[] }
  // 実行時エラーで停止した地点（この行・この状態で失敗した、を示す）
  | { type: "Error"; message: string; refVars?: string[]; refCells?: RefCell[]; refArrays?: string[] }
  // 代入の右辺が計算式のとき、計算過程を見せる
  | {
      type: "Calculation";
      expr: string;
      substituted: string;
      result: Value;
      span?: Span;
      refVars?: string[];
      refCells?: RefCell[];
      refArrays?: string[];
    };

// コード行内の列範囲 [開始, 終了)（ハイライト用）
export type Span = [number, number];

// 計算・判定で参照している配列セル（添字はユーザー基準）
export interface RefCell {
  name: string;
  indices: number[];
}

// コンパイル結果。エラー時は frames が空で error に行番号付きメッセージ。
export interface CompileResult {
  frames: ExecutionFrame[];
  error?: PseudoError;
}

export interface PseudoError {
  line: number; // 1始まり（不明な場合は 0）
  message: string;
}
