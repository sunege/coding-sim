// 抽象構文木（AST）の定義。
// すべてのノードは元の行番号 line（1始まり）を保持し、ExecutionFrame.currentLine に使う。

export type Program = Stmt[];

// 行内の列範囲 [開始, 終了)（ハイライト用）
export type Span = [number, number];

export type Stmt =
  | AssignStmt
  | ArrayAssignStmt
  | IfStmt
  | ForStmt
  | WhileStmt
  | PrintStmt;

export interface AssignStmt {
  kind: "Assign";
  line: number;
  name: string;
  expr: Expr;
  exprSpan: Span; // 右辺の列範囲
}

export interface ArrayAssignStmt {
  kind: "ArrayAssign";
  line: number;
  name: string;
  indices: Expr[]; // A[i] は1つ、A[i][j] は2つ
  expr: Expr;
  exprSpan: Span; // 右辺の列範囲
}

// もし〜ならば: / そうでなければ もし〜ならば: / そうでなければ:
// branches は上から順に評価し、最初に真になった body を実行する。
// elseBody は全 branch が偽のとき実行（無ければ undefined）。
export interface IfStmt {
  kind: "If";
  line: number;
  branches: { line: number; cond: Expr; condSpan: Span; body: Stmt[] }[];
  elseBody?: Stmt[];
}

// <変数> を <from> から <to> まで <step> ずつ (増やし|減らし) ながら繰り返す:
export interface ForStmt {
  kind: "For";
  line: number;
  varName: string;
  from: Expr;
  to: Expr;
  step: Expr;
  direction: "up" | "down";
  body: Stmt[];
}

// <条件> の間繰り返す:
export interface WhileStmt {
  kind: "While";
  line: number;
  cond: Expr;
  condSpan: Span; // 条件の列範囲
  body: Stmt[];
}

// 表示する(式, 式, ...)
export interface PrintStmt {
  kind: "Print";
  line: number;
  args: Expr[];
  argSpans: Span[]; // 各引数の列範囲（計算過程の強調用。args と同じ順序・長さ）
}

export type Expr =
  | NumberLit
  | StringLit
  | ArrayLit
  | VarRef
  | ArrayRef
  | BinaryOp
  | UnaryOp
  | CallExpr;

export interface NumberLit {
  kind: "Number";
  line: number;
  value: number;
}

export interface StringLit {
  kind: "String";
  line: number;
  value: string;
}

export interface ArrayLit {
  kind: "ArrayLit";
  line: number;
  elements: Expr[];
}

export interface VarRef {
  kind: "Var";
  line: number;
  name: string;
}

export interface ArrayRef {
  kind: "ArrayRef";
  line: number;
  name: string;
  indices: Expr[]; // A[i] は1つ、A[i][j] は2つ
}

export interface BinaryOp {
  kind: "Binary";
  line: number;
  op: string; // + - × ÷ % == != >= <= > < and or
  left: Expr;
  right: Expr;
}

export interface UnaryOp {
  kind: "Unary";
  line: number;
  op: string; // not, -（負号）
  operand: Expr;
}

// 組み込み関数呼び出し（要素数・最大値・最小値・乱数）
export interface CallExpr {
  kind: "Call";
  line: number;
  name: string;
  args: Expr[];
}

// 式を元の擬似言語表記の文字列へ復元する（計算過程の表示用）。
// ネストした二項演算はかっこで包み、評価順を明確にする。
export function exprToString(expr: Expr): string {
  const wrap = (e: Expr) =>
    e.kind === "Binary" ? `(${exprToString(e)})` : exprToString(e);
  switch (expr.kind) {
    case "Number":
      return String(expr.value);
    case "String":
      return `"${expr.value}"`;
    case "Var":
      return expr.name;
    case "ArrayRef":
      return `${expr.name}${expr.indices.map((i) => `[${exprToString(i)}]`).join("")}`;
    case "ArrayLit":
      return `[${expr.elements.map(exprToString).join(", ")}]`;
    case "Unary":
      return expr.op === "not"
        ? `not ${wrap(expr.operand)}`
        : `-${wrap(expr.operand)}`;
    case "Binary":
      return `${wrap(expr.left)} ${expr.op} ${wrap(expr.right)}`;
    case "Call":
      return `${expr.name}(${expr.args.map(exprToString).join(", ")})`;
  }
}

// 計算ステップを見せる価値があるのは「実際に計算する式」のとき
export function isComputation(expr: Expr): boolean {
  return expr.kind === "Binary" || expr.kind === "Unary" || expr.kind === "Call";
}
