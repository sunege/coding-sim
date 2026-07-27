// AST を走査して ExecutionFrame[] を生成する。
// 逐次計算はここで完結し、UI は生成済みフレームを再生するだけ（要件 §6）。
import { Program, Stmt, Expr, exprToString, isComputation } from "./ast";
import { AnimationEvent, ExecutionFrame, RefCell, Span, Value } from "../types";

export class RuntimeError extends Error {
  // エラーで停止するまでに生成したフレーム列（実行過程の可視化に使う）
  frames?: ExecutionFrame[];
  constructor(public line: number, message: string) {
    super(message);
    this.name = "RuntimeError";
  }
}

// 実行ステップ上限（無限ループ対策）
const STEP_LIMIT = 10000;

// 評価中の内部値（真偽値は条件・論理演算でのみ生じ、変数には保存しない）
type EvalValue = Value | boolean;

// 入れ子配列も含めて値を深くコピーする（フレーム間で参照が共有されないように）
function cloneValue(v: Value): Value {
  return Array.isArray(v) ? v.map(cloneValue) : v;
}

// 式が参照している変数・配列セル・配列全体（青ハイライト用）
interface Refs {
  vars: string[];
  cells: RefCell[];
  arrays: string[];
}

export function interpret(program: Program, arrayBase: 0 | 1 = 0): ExecutionFrame[] {
  return new Interpreter(arrayBase).run(program);
}

class Interpreter {
  constructor(private base: 0 | 1) {}

  private variables: Record<string, Value> = {};
  private arrays: Record<string, Value[]> = {};
  private output: string[] = [];
  private frames: ExecutionFrame[] = [];
  private step = 0;
  private executed = 0; // 実行した文の数（上限チェック用）
  private reads: AnimationEvent[] = []; // 式評価中に発生した配列参照
  private recording = true; // 配列参照を reads に記録するか（substitute中はfalse）

  run(program: Program): ExecutionFrame[] {
    this.pushFrame(0, "プログラムを開始します");
    try {
      this.execBlock(program);
    } catch (e) {
      if (e instanceof RuntimeError) {
        // 失敗した行・その時点の状態を1フレーム残す（直前までの実行過程も frames に残っている）。
        // これで「エラーの起きた行まで実行して、なぜ失敗したかを見る」ことができる。
        this.pushFrame(e.line, `エラーで停止しました：${e.message}`, {
          type: "Error",
          message: e.message,
        });
        e.frames = this.frames;
      }
      throw e;
    }
    this.pushFrame(0, "プログラムが終了しました");
    return this.frames;
  }

  private pushFrame(line: number, message: string, animation?: AnimationEvent) {
    this.frames.push({
      step: this.step++,
      currentLine: line,
      variables: { ...this.variables },
      arrays: Object.fromEntries(
        Object.entries(this.arrays).map(([k, v]) => [k, v.map(cloneValue)])
      ),
      output: [...this.output],
      message,
      animation,
    });
  }

  private execBlock(stmts: Stmt[]) {
    for (const s of stmts) this.execStmt(s);
  }

  private tick(line: number) {
    if (++this.executed > STEP_LIMIT) {
      throw new RuntimeError(line, "実行ステップが多すぎます（無限ループの可能性）");
    }
  }

  private execStmt(stmt: Stmt) {
    this.tick(stmt.line);
    switch (stmt.kind) {
      case "Assign":
        return this.execAssign(stmt);
      case "ArrayAssign":
        return this.execArrayAssign(stmt);
      case "If":
        return this.execIf(stmt);
      case "For":
        return this.execFor(stmt);
      case "While":
        return this.execWhile(stmt);
      case "Print":
        return this.execPrint(stmt);
    }
  }

  // 右辺が単一の変数のとき「変数 X を参照します」フレームを出す（a = b の参照ステップ）
  private maybeEmitVarRead(line: number, expr: Expr) {
    if (expr.kind === "Var" && expr.name in this.variables) {
      this.pushFrame(line, `変数 ${expr.name} を参照します`, {
        type: "VariableRead",
        name: expr.name,
      });
    }
  }

  private flushReads(line: number) {
    for (const r of this.reads) {
      if (r.type === "ArrayRead") {
        const ref = `${r.name}${r.indices.map((i) => `[${i}]`).join("")}`;
        this.pushFrame(line, `配列 ${ref} を参照します`, r);
      }
    }
    this.reads = [];
  }

  // 右辺が計算式なら、計算過程（式→値を代入→結果）のフレームを1つ生成する
  private emitCalculation(line: number, expr: Expr, result: Value, span: Span) {
    if (!isComputation(expr)) return;
    const original = exprToString(expr);
    const substituted = this.substitute(expr);
    const refs = this.collectRefs(expr);
    this.pushFrame(line, `${original} を計算します（${substituted} = ${fmt(result)}）`, {
      type: "Calculation",
      expr: original,
      substituted,
      result,
      span,
      refVars: refs.vars,
      refCells: refs.cells,
      refArrays: refs.arrays,
    });
  }

  // 式が参照している変数名・配列セル・配列全体を集める（青ハイライト用）
  private collectRefs(expr: Expr): Refs {
    const refs: Refs = { vars: [], cells: [], arrays: [] };
    const walk = (e: Expr) => {
      switch (e.kind) {
        case "Var":
          if (e.name in this.variables) {
            if (!refs.vars.includes(e.name)) refs.vars.push(e.name);
          } else if (e.name in this.arrays) {
            // 配列名そのものの参照（例: 要素数(A), 表示する(A)）→ 配列全体
            if (!refs.arrays.includes(e.name)) refs.arrays.push(e.name);
          }
          break;
        case "ArrayRef": {
          e.indices.forEach(walk); // 添字に使う変数もハイライト対象
          const idxVals = e.indices.map((ix) => this.peekValue(ix));
          if (idxVals.every((v) => typeof v === "number")) {
            refs.cells.push({ name: e.name, indices: idxVals as number[] });
          }
          break;
        }
        case "Binary":
          walk(e.left);
          walk(e.right);
          break;
        case "Unary":
          walk(e.operand);
          break;
        case "Call":
          e.args.forEach(walk);
          break;
        case "ArrayLit":
          e.elements.forEach(walk);
          break;
      }
    };
    walk(expr);
    return refs;
  }

  // 複数の式の参照をまとめる
  // 表示する(...) の引数1つ分の計算ステップ。真偽値になる式は判定として見せる。
  private emitPrintArgStep(line: number, expr: Expr, value: EvalValue, span: Span) {
    if (!isComputation(expr)) return;
    if (Array.isArray(value)) return; // 配列を返す式は「計算」として見せない
    const original = exprToString(expr);
    const substituted = this.substitute(expr);
    const refs = this.collectRefs(expr);
    if (typeof value === "boolean") {
      this.pushFrame(line, `${original} → ${substituted} → ${value ? "真" : "偽"}`, {
        type: "Comparison",
        expr: original,
        substituted,
        result: value,
        span,
        refVars: refs.vars,
        refCells: refs.cells,
        refArrays: refs.arrays,
      });
      return;
    }
    this.pushFrame(line, `${original} を計算します（${substituted} = ${fmt(value)}）`, {
      type: "Calculation",
      expr: original,
      substituted,
      result: value,
      span,
      refVars: refs.vars,
      refCells: refs.cells,
      refArrays: refs.arrays,
    });
  }

  private collectRefsAll(exprs: Expr[]): Refs {
    const out: Refs = { vars: [], cells: [], arrays: [] };
    for (const e of exprs) {
      const r = this.collectRefs(e);
      for (const v of r.vars) if (!out.vars.includes(v)) out.vars.push(v);
      out.cells.push(...r.cells);
      for (const a of r.arrays) if (!out.arrays.includes(a)) out.arrays.push(a);
    }
    return out;
  }

  // 式中の変数・配列参照を現在の値に置き換えた文字列を作る（計算過程の表示用）
  private substitute(expr: Expr): string {
    const wrap = (e: Expr) =>
      e.kind === "Binary" ? `(${this.substitute(e)})` : this.substitute(e);
    switch (expr.kind) {
      case "Number":
        return String(expr.value);
      case "String":
        return `"${expr.value}"`;
      case "Var":
        if (expr.name in this.variables) return fmt(this.variables[expr.name]);
        // 配列名なら中身を見せる（要素数(A) → 要素数([4, 8, 1, 9]) のように）
        if (expr.name in this.arrays) {
          return `[${this.arrays[expr.name].map(fmt).join(", ")}]`;
        }
        return expr.name;
      case "ArrayRef": {
        const v = this.peekValue(expr);
        return v === undefined ? exprToString(expr) : fmt(v);
      }
      case "ArrayLit":
        return `[${expr.elements.map((e) => this.substitute(e)).join(", ")}]`;
      case "Unary":
        return expr.op === "not"
          ? `not ${wrap(expr.operand)}`
          : `-${wrap(expr.operand)}`;
      case "Binary":
        return `${wrap(expr.left)} ${expr.op} ${wrap(expr.right)}`;
      case "Call":
        return `${expr.name}(${expr.args.map((e) => this.substitute(e)).join(", ")})`;
    }
  }

  // 副作用（reads記録）なしで式を評価する。表示用の値取得に使う。
  private peekValue(expr: Expr): Value | undefined {
    const prev = this.recording;
    this.recording = false;
    try {
      const v = this.evaluate(expr);
      return typeof v === "boolean" ? undefined : v;
    } catch {
      return undefined;
    } finally {
      this.recording = prev;
    }
  }

  private execAssign(stmt: Extract<Stmt, { kind: "Assign" }>) {
    // 配列リテラルの代入は配列の生成として扱う（例: A = [0, 0]）
    if (stmt.expr.kind === "ArrayLit") {
      const values = this.evalArrayLiteral(stmt.expr);
      this.arrays[stmt.name] = values;
      this.pushFrame(stmt.line, `配列 ${stmt.name} を [${values.map(fmt).join(", ")}] で初期化します`);
      return;
    }
    this.reads = [];
    const raw = this.evaluate(stmt.expr);
    this.flushReads(stmt.line);
    this.maybeEmitVarRead(stmt.line, stmt.expr);
    const value = this.asScalar(raw, stmt.line);
    this.emitCalculation(stmt.line, stmt.expr, value, stmt.exprSpan);
    const from = stmt.expr.kind === "Var" ? stmt.expr.name : undefined;
    const refs = this.collectRefs(stmt.expr); // 右辺の参照元（青ハイライト用）
    const isNew = !(stmt.name in this.variables);

    // 1) 代入先を示す（まだ値は変えない）
    this.pushFrame(
      stmt.line,
      isNew
        ? `代入先は ${stmt.name} です。まだ無いので新しく作ります`
        : `代入先は ${stmt.name} です`,
      {
        type: "AssignTarget",
        name: stmt.name,
        isNew,
        refVars: refs.vars,
        refCells: refs.cells,
        refArrays: refs.arrays,
      }
    );

    // 2) ここで値が入る
    this.variables[stmt.name] = value;
    this.pushFrame(
      stmt.line,
      isNew
        ? `${stmt.name} を ${fmt(value)} で初期化します`
        : `変数 ${stmt.name} に ${fmt(value)} を代入します`,
      {
        type: "VariableAssignment",
        name: stmt.name,
        value,
        from,
        refVars: refs.vars,
        refCells: refs.cells,
        refArrays: refs.arrays,
      }
    );
  }

  private execArrayAssign(stmt: Extract<Stmt, { kind: "ArrayAssign" }>) {
    this.reads = [];
    const userIndices = stmt.indices.map((e) =>
      this.asNumber(this.evaluate(e), stmt.line, "添字")
    );
    const raw = this.evaluate(stmt.expr);
    this.flushReads(stmt.line);
    this.maybeEmitVarRead(stmt.line, stmt.expr);
    const value = this.asScalar(raw, stmt.line);
    this.emitCalculation(stmt.line, stmt.expr, value, stmt.exprSpan);

    if (!(stmt.name in this.arrays)) {
      throw new RuntimeError(stmt.line, `配列 ${stmt.name} は未定義です`);
    }
    // 最後の次元の手前までたどり、最後の位置に書き込む
    let target: Value = this.arrays[stmt.name];
    for (let k = 0; k < userIndices.length - 1; k++) {
      if (!Array.isArray(target)) {
        throw new RuntimeError(stmt.line, `${stmt.name} の添字が多すぎます`);
      }
      target = target[this.arrayPos(stmt.name, target, userIndices[k], stmt.line)];
    }
    if (!Array.isArray(target)) {
      throw new RuntimeError(stmt.line, `${stmt.name} の添字が多すぎます`);
    }
    const lastPos = this.arrayPos(
      stmt.name,
      target,
      userIndices[userIndices.length - 1],
      stmt.line
    );

    // 右辺と添字が参照している変数・配列（青ハイライト用）
    const refs = this.collectRefsAll([stmt.expr, ...stmt.indices]);
    const ref = `${stmt.name}${userIndices.map((i) => `[${i}]`).join("")}`;

    // 1) 代入先を示す（まだ値は変えない。参照元も青で表示し続ける）
    this.pushFrame(stmt.line, `代入先は ${ref} です`, {
      type: "ArrayAssignTarget",
      name: stmt.name,
      indices: userIndices,
      refVars: refs.vars,
      refCells: refs.cells,
      refArrays: refs.arrays,
    });

    // 2) ここで値が入る
    target[lastPos] = value;
    this.pushFrame(stmt.line, `${ref} に ${fmt(value)} を代入します`, {
      type: "ArrayWrite",
      name: stmt.name,
      indices: userIndices,
      value,
      refVars: refs.vars,
      refCells: refs.cells,
      refArrays: refs.arrays,
    });
  }

  // ユーザー添字（base始まり）を内部位置（0始まり）に変換し、範囲を検証する
  private arrayPos(name: string, arr: Value[], userIdx: number, line: number): number {
    const pos = userIdx - this.base;
    if (pos < 0 || pos >= arr.length) {
      // なぜ範囲外なのかが分かるよう、有効な添字の範囲を添える
      const lo = this.base;
      const hi = this.base + arr.length - 1;
      throw new RuntimeError(
        line,
        `${name}[${userIdx}] は範囲外です（${name} の添字は ${lo}〜${hi}）`,
      );
    }
    return pos;
  }

  private execIf(stmt: Extract<Stmt, { kind: "If" }>) {
    for (const branch of stmt.branches) {
      if (this.evalCondition(branch.line, branch.cond, branch.condSpan)) {
        this.execBlock(branch.body);
        return;
      }
    }
    if (stmt.elseBody) {
      this.pushFrame(stmt.line, "どの条件にも当てはまらないので「そうでなければ」を実行します");
      this.execBlock(stmt.elseBody);
    }
  }

  private execFor(stmt: Extract<Stmt, { kind: "For" }>) {
    const from = this.asNumber(this.evaluate(stmt.from), stmt.line, "初期値");
    const to = this.asNumber(this.evaluate(stmt.to), stmt.line, "終了値");
    const step = this.asNumber(this.evaluate(stmt.step), stmt.line, "増分");
    if (step <= 0) throw new RuntimeError(stmt.line, "増分は1以上にしてください");

    const cont = (i: number) => (stmt.direction === "up" ? i <= to : i >= to);
    const delta = stmt.direction === "up" ? step : -step;

    // 終了条件の表示（例: 「i は n - 2 = 3 まで」。上限が数値リテラルなら値の併記は省く）
    const toText = exprToString(stmt.to);
    const boundDesc =
      stmt.to.kind === "Number" ? `${toText} まで` : `${toText} = ${to} まで`;

    for (let i = from; cont(i); i += delta) {
      this.tick(stmt.line);
      this.variables[stmt.varName] = i;
      this.pushFrame(
        stmt.line,
        `繰り返し: ${stmt.varName} = ${i}（${stmt.varName} は ${boundDesc}）`,
        { type: "VariableAssignment", name: stmt.varName, value: i }
      );
      this.execBlock(stmt.body);
    }
  }

  private execWhile(stmt: Extract<Stmt, { kind: "While" }>) {
    while (this.evalCondition(stmt.line, stmt.cond, stmt.condSpan)) {
      this.tick(stmt.line);
      this.execBlock(stmt.body);
    }
  }

  private execPrint(stmt: Extract<Stmt, { kind: "Print" }>) {
    this.reads = [];
    // 表示する(A) のように配列名を直接渡したら配列全体を出す
    const parts = stmt.args.map((a) =>
      a.kind === "Var" && a.name in this.arrays
        ? this.arrays[a.name]
        : this.evaluate(a)
    );
    this.flushReads(stmt.line);
    // 表示の前に、引数が計算式なら「計算します」の1ステップを挟む（計算・判定エリアに出す）
    stmt.args.forEach((a, k) => {
      this.emitPrintArgStep(stmt.line, a, parts[k], stmt.argSpans[k]);
    });
    const text = parts.map((p) => fmt(p)).join("");
    this.output.push(text);
    const refs = this.collectRefsAll(stmt.args); // 表示する(...) が参照する変数・配列（青）
    this.pushFrame(stmt.line, `「${text}」を表示します`, {
      type: "Output",
      text,
      refVars: refs.vars,
      refCells: refs.cells,
      refArrays: refs.arrays,
    });
  }

  // 条件を評価し、判定フレーム（式 → 値を入れた式 → 真偽）を1つ生成する
  private evalCondition(line: number, cond: Expr, span: Span): boolean {
    this.reads = [];
    const v = this.evaluate(cond);
    this.flushReads(line);
    const result = truthy(v);
    const original = exprToString(cond);
    const substituted = this.substitute(cond);
    const refs = this.collectRefs(cond);
    this.pushFrame(
      line,
      `${original} → ${substituted} → ${result ? "真" : "偽"}`,
      {
        type: "Comparison",
        expr: original,
        substituted,
        result,
        span,
        refVars: refs.vars,
        refCells: refs.cells,
        refArrays: refs.arrays,
      }
    );
    return result;
  }

  // ---- 式評価 ----
  private evaluate(expr: Expr): EvalValue {
    switch (expr.kind) {
      case "Number":
        return expr.value;
      case "String":
        return expr.value;
      case "Var": {
        if (!(expr.name in this.variables)) {
          throw new RuntimeError(expr.line, `変数 ${expr.name} は未定義です`);
        }
        return this.variables[expr.name];
      }
      case "ArrayLit":
        return this.evalArrayLiteral(expr);
      case "ArrayRef": {
        if (!(expr.name in this.arrays)) {
          throw new RuntimeError(expr.line, `配列 ${expr.name} は未定義です`);
        }
        // 各次元を順にたどる（A[i] は1次元、A[i][j] は2次元）
        let current: Value = this.arrays[expr.name];
        const userIndices: number[] = [];
        for (const idxExpr of expr.indices) {
          if (!Array.isArray(current)) {
            throw new RuntimeError(expr.line, `${expr.name} の添字が多すぎます`);
          }
          const idx = this.asNumber(this.evaluate(idxExpr), expr.line, "添字");
          userIndices.push(idx);
          current = current[this.arrayPos(expr.name, current, idx, expr.line)];
        }
        if (this.recording) {
          // 添字に使った変数なども青ハイライト対象にする
          const idxRefs = this.collectRefsAll(expr.indices);
          this.reads.push({
            type: "ArrayRead",
            name: expr.name,
            indices: userIndices,
            refVars: idxRefs.vars,
            refCells: idxRefs.cells,
            refArrays: idxRefs.arrays,
          });
        }
        return current;
      }
      case "Unary": {
        if (expr.op === "not") return !truthy(this.evaluate(expr.operand));
        // 負号
        return -this.asNumber(this.evaluate(expr.operand), expr.line, "数値");
      }
      case "Binary":
        return this.evalBinary(expr);
      case "Call":
        return this.evalCall(expr);
    }
  }

  // 組み込み関数の評価
  private evalCall(expr: Extract<Expr, { kind: "Call" }>): EvalValue {
    const { name, args, line } = expr;

    if (name === "要素数") {
      if (args.length !== 1) {
        throw new RuntimeError(line, "要素数() は配列を1つ指定します");
      }
      const a = args[0];
      // 配列名そのもの（要素数(A)＝行数）も、A[0] のような部分参照（＝列数）も受け付ける
      const arr =
        a.kind === "Var" && a.name in this.arrays
          ? this.arrays[a.name]
          : this.evaluate(a);
      if (!Array.isArray(arr)) {
        throw new RuntimeError(line, "要素数() には配列を指定してください");
      }
      return arr.length;
    }

    // 最大値・最小値・乱数 は数値2つ
    if (args.length !== 2) {
      throw new RuntimeError(line, `${name}() は値を2つ指定します`);
    }
    const a = this.asNumber(this.evaluate(args[0]), line, "数値");
    const b = this.asNumber(this.evaluate(args[1]), line, "数値");
    switch (name) {
      case "最大値":
        return Math.max(a, b);
      case "最小値":
        return Math.min(a, b);
      case "乱数": {
        const lo = Math.ceil(Math.min(a, b));
        const hi = Math.floor(Math.max(a, b));
        return Math.floor(Math.random() * (hi - lo + 1)) + lo;
      }
      default:
        throw new RuntimeError(line, `未対応の関数です: ${name}`);
    }
  }

  private evalBinary(expr: Extract<Expr, { kind: "Binary" }>): EvalValue {
    const { op, line } = expr;
    if (op === "and") return truthy(this.evaluate(expr.left)) && truthy(this.evaluate(expr.right));
    if (op === "or") return truthy(this.evaluate(expr.left)) || truthy(this.evaluate(expr.right));

    const l = this.evaluate(expr.left);
    const r = this.evaluate(expr.right);

    if (["==", "!=", ">=", "<=", ">", "<"].includes(op)) {
      return this.compare(op, l, r, line);
    }

    // 文字列結合（+ のみ）
    if (op === "+" && typeof l === "string" && typeof r === "string") {
      return l + r;
    }
    const a = this.asNumber(l, line, "数値");
    const b = this.asNumber(r, line, "数値");
    switch (op) {
      case "+":
        return a + b;
      case "-":
        return a - b;
      case "×":
        return a * b;
      case "÷":
        if (b === 0) throw new RuntimeError(line, "0で割ることはできません");
        return Math.trunc(a / b); // 整数の商（共通テストの「÷」は商）
      case "/":
        if (b === 0) throw new RuntimeError(line, "0で割ることはできません");
        return a / b; // 実数の除算（7 / 2 → 3.5）
      case "%":
        if (b === 0) throw new RuntimeError(line, "0で割った余りは求められません");
        return a % b;
      default:
        throw new RuntimeError(line, `未対応の演算子です: ${op}`);
    }
  }

  private compare(op: string, l: EvalValue, r: EvalValue, line: number): boolean {
    if (op === "==") return l === r;
    if (op === "!=") return l !== r;
    const a = this.asNumber(l, line, "数値");
    const b = this.asNumber(r, line, "数値");
    switch (op) {
      case ">":
        return a > b;
      case ">=":
        return a >= b;
      case "<":
        return a < b;
      case "<=":
        return a <= b;
      default:
        throw new RuntimeError(line, `未対応の比較演算子です: ${op}`);
    }
  }

  // 配列リテラルを代入の右辺として展開する補助（execAssign 経由で呼ばれる）
  private evalArrayLiteral(expr: Extract<Expr, { kind: "ArrayLit" }>): Value[] {
    return expr.elements.map((e) => this.toStorable(this.evaluate(e), e.line));
  }

  private asNumber(v: EvalValue, line: number, what: string): number {
    if (typeof v !== "number") {
      throw new RuntimeError(line, `${what}には数値が必要です`);
    }
    return v;
  }

  private toStorable(v: EvalValue, line: number): Value {
    if (typeof v === "boolean") {
      throw new RuntimeError(line, "真偽値は変数や配列に保存できません");
    }
    return v;
  }

  // 変数や配列要素に入れられるスカラー値（真偽値・配列そのものは不可）
  private asScalar(v: EvalValue, line: number): Value {
    if (typeof v === "boolean") {
      throw new RuntimeError(line, "真偽値は変数や配列に保存できません");
    }
    if (Array.isArray(v)) {
      throw new RuntimeError(line, "配列そのものは代入できません");
    }
    return v;
  }
}

function truthy(v: EvalValue): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  return v !== "";
}

function fmt(v: EvalValue): string {
  if (typeof v === "boolean") return v ? "真" : "偽";
  if (Array.isArray(v)) return `[${v.map(fmt).join(", ")}]`;
  // 小数の浮動小数点誤差（0.30000000000000004 等）を丸めて表示する
  if (typeof v === "number" && !Number.isInteger(v)) {
    return String(Number(v.toFixed(10)));
  }
  return String(v);
}
