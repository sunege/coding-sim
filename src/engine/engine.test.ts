import { describe, it, expect } from "vitest";
import { compile } from "./index";
import { ExecutionFrame } from "../types";
import { ALL_BUILTIN_SAMPLES, answerSource } from "../samples";

const last = (frames: ExecutionFrame[]) => frames[frames.length - 1];
// 終了フレームの直前（最終状態を持つ実フレーム）
const finalState = (frames: ExecutionFrame[]) => frames[frames.length - 2];

describe("サンプル1: 変数", () => {
  const src = `x = 3
y = 5
x = x + y`;
  it("エラーなくコンパイルできる", () => {
    expect(compile(src).error).toBeUndefined();
  });
  it("最終的に x=8, y=5", () => {
    const { frames } = compile(src);
    expect(finalState(frames).variables).toEqual({ x: 8, y: 5 });
  });
  it("代入アニメーションを含む", () => {
    const { frames } = compile(src);
    const assigns = frames.filter((f) => f.animation?.type === "VariableAssignment");
    expect(assigns.length).toBeGreaterThanOrEqual(3);
  });
});

describe("小数・実数除算（÷ は商, / は実数）", () => {
  it("小数リテラルを保持する", () => {
    const { frames, error } = compile("x = 0.5\n表示する(x)");
    expect(error).toBeUndefined();
    expect(last(frames).output).toEqual(["0.5"]);
  });
  it("÷ は整数の商、/ は実数の除算", () => {
    const { frames } = compile("表示する(7 ÷ 2)\n表示する(7 / 2)");
    expect(last(frames).output).toEqual(["3", "3.5"]);
  });
  it("小数の乗算で半額計算ができる", () => {
    const { frames } = compile("nebiki = 0.5\n表示する(400 × nebiki)");
    expect(last(frames).output).toEqual(["200"]);
  });
  it("浮動小数点の誤差を丸めて表示する", () => {
    const { frames } = compile("表示する(0.1 + 0.2)");
    expect(last(frames).output).toEqual(["0.3"]);
  });
});

describe("日本語の論理演算子（かつ・または）", () => {
  it("かつ は and と同じ", () => {
    const src = `x = 3
もし x > 0 かつ x < 5 ならば:
  表示する("A")`;
    const { frames, error } = compile(src);
    expect(error).toBeUndefined();
    expect(last(frames).output).toEqual(["A"]);
  });
  it("または は or と同じ", () => {
    const src = `x = 9
もし x < 0 または x > 5 ならば:
  表示する("B")`;
    expect(last(compile(src).frames).output).toEqual(["B"]);
  });
});

describe("サンプル2: ループ", () => {
  const src = `sum = 0
i を 1 から 5 まで 1 ずつ増やしながら繰り返す:
  sum = sum + i
表示する(sum)`;
  it("合計15を出力する", () => {
    const { frames, error } = compile(src);
    expect(error).toBeUndefined();
    expect(last(frames).output).toEqual(["15"]);
    expect(finalState(frames).variables.sum).toBe(15);
  });
  it("ループ変数が1..5を取る", () => {
    const { frames } = compile(src);
    const loopValues = frames
      .filter((f) => f.message.startsWith("繰り返し: i ="))
      .map((f) => (f.animation as { value: number }).value);
    expect(loopValues).toEqual([1, 2, 3, 4, 5]);
  });
  it("ループの説明に終了条件が出る（計算式は値も併記）", () => {
    const src2 = `n = 5
i を 0 から n - 2 まで 1 ずつ増やしながら繰り返す:
  x = i`;
    const f = compile(src2).frames.find((f) => f.message.startsWith("繰り返し: i ="))!;
    expect(f.message).toContain("i は n - 2 = 3 まで");
  });
});

describe("サンプル3: 配列", () => {
  const src = `A = [0, 0]
A[0] = 10
A[1] = 20
x = A[0]
表示する(x)`;
  it("配列と参照が正しい", () => {
    const { frames, error } = compile(src);
    expect(error).toBeUndefined();
    expect(finalState(frames).arrays.A).toEqual([10, 20]);
    expect(finalState(frames).variables.x).toBe(10);
    expect(last(frames).output).toEqual(["10"]);
  });
  it("配列参照・書き込みアニメーションを含む", () => {
    const { frames } = compile(src);
    expect(frames.some((f) => f.animation?.type === "ArrayWrite")).toBe(true);
    expect(frames.some((f) => f.animation?.type === "ArrayRead")).toBe(true);
  });
});

describe("条件分岐", () => {
  it("真の分岐を実行する", () => {
    const src = `x = 10
もし x >= 5 ならば:
  y = 1
そうでなければ:
  y = 2`;
    const { frames } = compile(src);
    expect(finalState(frames).variables.y).toBe(1);
    expect(frames.some((f) => f.animation?.type === "Comparison")).toBe(true);
  });
  it("比較の判定過程（式・値・真偽）を持つ", () => {
    const src = `x = 1
y = 2
もし x > y ならば:
  z = 1`;
    const { frames } = compile(src);
    const cmp = frames.find((f) => f.animation?.type === "Comparison")!
      .animation as { expr: string; substituted: string; result: boolean };
    expect(cmp.expr).toBe("x > y");
    expect(cmp.substituted).toBe("1 > 2");
    expect(cmp.result).toBe(false);
  });
  it("複合条件(and)も値を入れて表示する", () => {
    const src = `x = 3
もし x > 0 and x < 5 ならば:
  z = 1`;
    const { frames } = compile(src);
    const cmp = frames.find((f) => f.animation?.type === "Comparison")!
      .animation as { substituted: string; result: boolean };
    expect(cmp.substituted).toBe("(3 > 0) and (3 < 5)");
    expect(cmp.result).toBe(true);
  });
  it("偽のとき else を実行する", () => {
    const src = `x = 2
もし x >= 5 ならば:
  y = 1
そうでなければ:
  y = 2`;
    const { frames } = compile(src);
    expect(finalState(frames).variables.y).toBe(2);
  });
  it("そうでなくもし（else if）の連鎖", () => {
    const src = `x = 3
もし x == 1 ならば:
  y = 10
そうでなくもし x == 3 ならば:
  y = 30
そうでなければ:
  y = 99`;
    expect(finalState(compile(src).frames).variables.y).toBe(30);
  });
  it("そうでなくもし が複数続く", () => {
    const src = `x = 5
もし x == 1 ならば:
  y = 1
そうでなくもし x == 2 ならば:
  y = 2
そうでなくもし x == 5 ならば:
  y = 5
そうでなければ:
  y = 0`;
    expect(finalState(compile(src).frames).variables.y).toBe(5);
  });
  it("そうでなければ もし の連鎖", () => {
    const src = `x = 3
もし x == 1 ならば:
  y = 10
そうでなければ もし x == 3 ならば:
  y = 30
そうでなければ:
  y = 99`;
    expect(finalState(compile(src).frames).variables.y).toBe(30);
  });
});

describe("ネストしたループ", () => {
  it("二重ループで合計が一致する", () => {
    const src = `sum = 0
i を 1 から 3 まで 1 ずつ増やしながら繰り返す:
  j を 1 から 2 まで 1 ずつ増やしながら繰り返す:
    sum = sum + 1`;
    expect(finalState(compile(src).frames).variables.sum).toBe(6);
  });
});

describe("while ループ", () => {
  it("条件繰り返しが動く", () => {
    const src = `x = 0
x < 3 の間繰り返す:
  x = x + 1`;
    expect(finalState(compile(src).frames).variables.x).toBe(3);
  });
});

describe("演算子と文字列", () => {
  it("× ÷ % が使える（÷ は整数の商）", () => {
    const src = `a = 7 % 3
b = 2 × 3
c = 10 ÷ 2
d = 7 ÷ 2`;
    const v = finalState(compile(src).frames).variables;
    expect(v).toEqual({ a: 1, b: 6, c: 5, d: 3 });
  });
  it("文字列の結合と表示", () => {
    const src = `s = "合" + "格"
表示する(s)`;
    expect(last(compile(src).frames).output).toEqual(["合格"]);
  });
});

describe("計算ステップ", () => {
  it("計算式の代入で式・代入後・結果を持つフレームを生成する", () => {
    const src = `x = 3
x = x + 1`;
    const { frames } = compile(src);
    const calc = frames.find((f) => f.animation?.type === "Calculation");
    expect(calc).toBeDefined();
    const anim = calc!.animation as {
      expr: string;
      substituted: string;
      result: number;
    };
    expect(anim.expr).toBe("x + 1");
    expect(anim.substituted).toBe("3 + 1");
    expect(anim.result).toBe(4);
  });
  it("配列参照を含む計算は値に置き換わる", () => {
    const src = `A = [10, 20]
x = A[0] + A[1]`;
    const { frames } = compile(src);
    const anim = frames.find((f) => f.animation?.type === "Calculation")!
      .animation as { substituted: string; result: number };
    expect(anim.substituted).toBe("10 + 20");
    expect(anim.result).toBe(30);
  });
  it("単純な代入（リテラル・変数のみ）では計算フレームを作らない", () => {
    const src = `x = 3
y = x`;
    const { frames } = compile(src);
    expect(frames.some((f) => f.animation?.type === "Calculation")).toBe(false);
  });
  it("表示する(a + b) は表示の前に計算フレームを挟む", () => {
    const src = `a = 3
b = 4
表示する(a + b)`;
    const { frames } = compile(src);
    const ci = frames.findIndex((f) => f.animation?.type === "Calculation");
    const oi = frames.findIndex((f) => f.animation?.type === "Output");
    expect(ci).toBeGreaterThanOrEqual(0);
    expect(ci).toBeLessThan(oi); // 計算 → 表示 の順
    const anim = frames[ci].animation as {
      expr: string;
      substituted: string;
      result: number;
      span: [number, number];
    };
    expect(anim.expr).toBe("a + b");
    expect(anim.substituted).toBe("3 + 4");
    expect(anim.result).toBe(7);
    // span は引数の式だけを指す（"表示する(" の後ろから ")" の手前まで）
    expect(src.split("\n")[2].slice(anim.span[0], anim.span[1])).toBe("a + b");
    expect(last(frames).output).toEqual(["7"]);
  });
  it("表示する(x) のように計算でない引数では計算フレームを作らない", () => {
    const { frames } = compile(`A = [10, 20]\nx = 5\n表示する(x, A[0], A)`);
    expect(
      frames.filter((f) => f.animation?.type === "Calculation").length
    ).toBe(0);
  });
  it("表示する の引数が真偽値になる式なら判定フレームになる", () => {
    const { frames } = compile(`a = 3\n表示する(a > 1)`);
    const cmp = frames.find((f) => f.animation?.type === "Comparison")!.animation as {
      substituted: string;
      result: boolean;
    };
    expect(cmp.substituted).toBe("3 > 1");
    expect(cmp.result).toBe(true);
  });
  it("表示する の引数が複数の計算式なら引数ごとに計算フレームを作る", () => {
    const { frames } = compile(`a = 3\nb = 4\n表示する(a + b, "/", a × b)`);
    const calcs = frames
      .filter((f) => f.animation?.type === "Calculation")
      .map((f) => (f.animation as { substituted: string }).substituted);
    expect(calcs).toEqual(["3 + 4", "3 × 4"]);
    expect(last(frames).output).toEqual(["7/12"]);
  });
});

describe("2次元配列", () => {
  it("2次元リテラルの初期化と参照", () => {
    const src = `A = [[1, 2, 3], [4, 5, 6]]
x = A[1][2]`;
    const { frames, error } = compile(src);
    expect(error).toBeUndefined();
    expect(finalState(frames).variables.x).toBe(6);
  });
  it("2次元配列への書き込み", () => {
    const src = `A = [[0, 0], [0, 0]]
A[0][1] = 7
A[1][0] = 9`;
    expect(finalState(compile(src).frames).arrays.A).toEqual([
      [0, 7],
      [9, 0],
    ]);
  });
  it("ネストループで2次元配列を合計", () => {
    const src = `A = [[1, 2, 3], [4, 5, 6]]
gokei = 0
i を 0 から 1 まで 1 ずつ増やしながら繰り返す:
  j を 0 から 2 まで 1 ずつ増やしながら繰り返す:
    gokei = gokei + A[i][j]
表示する(gokei)`;
    const { frames, error } = compile(src);
    expect(error).toBeUndefined();
    expect(last(frames).output).toEqual(["21"]);
  });
  it("要素数: 行数と列数", () => {
    const src = `A = [[1, 2, 3], [4, 5, 6]]
rows = 要素数(A)
cols = 要素数(A[0])`;
    const v = finalState(compile(src).frames).variables;
    expect(v).toEqual({ rows: 2, cols: 3 });
  });
  it("1始まりの2次元配列", () => {
    const src = `A = [[1, 2], [3, 4]]
x = A[2][1]`;
    expect(finalState(compile(src, 1).frames).variables.x).toBe(3);
  });
  it("ArrayWrite アニメーションが多次元の添字を持つ", () => {
    const src = `A = [[0, 0], [0, 0]]
A[1][0] = 9`;
    const w = compile(src).frames.find((f) => f.animation?.type === "ArrayWrite")!
      .animation as { indices: number[] };
    expect(w.indices).toEqual([1, 0]);
  });
});

describe("組み込み関数", () => {
  it("要素数・最大値・最小値", () => {
    const src = `A = [4, 8, 1]
n = 要素数(A)
mx = 最大値(3, 9)
mn = 最小値(3, 9)`;
    const v = finalState(compile(src).frames).variables;
    expect(v).toEqual({ n: 3, mx: 9, mn: 3 });
  });
  it("乱数は a 以上 b 以下の整数", () => {
    const src = `x = 乱数(1, 6)`;
    for (let t = 0; t < 30; t++) {
      const x = finalState(compile(src).frames).variables.x as number;
      expect(Number.isInteger(x)).toBe(true);
      expect(x).toBeGreaterThanOrEqual(1);
      expect(x).toBeLessThanOrEqual(6);
    }
  });
  it("関数呼び出しも計算ステップに表示される", () => {
    const src = `x = 最大値(3, 9)`;
    const anim = compile(src).frames.find((f) => f.animation?.type === "Calculation")!
      .animation as { substituted: string; result: number };
    expect(anim.substituted).toBe("最大値(3, 9)");
    expect(anim.result).toBe(9);
  });
});

describe("配列の添字の始まり", () => {
  const src = `A = [10, 20, 30]
A[1] = 99
x = A[1]`;
  it("0始まり（デフォルト）", () => {
    const { frames } = compile(src, 0);
    expect(finalState(frames).arrays.A).toEqual([10, 99, 30]);
    expect(finalState(frames).variables.x).toBe(99);
  });
  it("1始まり", () => {
    const { frames } = compile(src, 1);
    expect(finalState(frames).arrays.A).toEqual([99, 20, 30]);
    expect(finalState(frames).variables.x).toBe(99);
  });
  it("1始まりで0番は範囲外", () => {
    const { error } = compile(`A = [1, 2]\nx = A[0]`, 1);
    expect(error?.message).toContain("範囲外");
  });
  it("範囲外エラーは有効な添字の範囲を示す", () => {
    const { error } = compile(`A = [1, 2, 3, 4]\nx = A[5]`, 1);
    expect(error?.message).toContain("A の添字は 1〜4");
  });
  it("実行時エラーは停止までのフレームと Error フレームを残す", () => {
    // ループで添字が範囲を超えて停止する。停止までの実行過程と最終エラーフレームが残る。
    const src = `A = [10, 20, 30]\ni を 1 から 5 まで 1 ずつ増やしながら繰り返す:\n  x = A[i]`;
    const { frames, error } = compile(src, 1);
    expect(error?.message).toContain("範囲外");
    expect(frames.length).toBeGreaterThan(0);
    const errFrame = last(frames);
    expect(errFrame.animation?.type).toBe("Error");
    expect(errFrame.currentLine).toBe(3); // エラーの起きた行
    // 停止直前の状態が見える：範囲を超えた添字 i=4 が変数に残っている
    expect(errFrame.variables.i).toBe(4);
    expect(errFrame.arrays.A).toEqual([10, 20, 30]);
  });
});

describe("ハイライト範囲(span)", () => {
  it("代入の右辺の span が式の部分を指す", () => {
    const src = `x = 3\nx = x + 1`;
    const calc = compile(src).frames.find((f) => f.animation?.type === "Calculation")!;
    const span = (calc.animation as { span: [number, number] }).span;
    expect(src.split("\n")[1].slice(span[0], span[1])).toBe("x + 1");
  });
  it("条件の span が条件の部分を指す", () => {
    const src = `x = 1\ny = 2\nもし x > y ならば:\n  z = 1`;
    const cmp = compile(src).frames.find((f) => f.animation?.type === "Comparison")!;
    const span = (cmp.animation as { span: [number, number] }).span;
    expect(src.split("\n")[2].slice(span[0], span[1])).toBe("x > y");
  });
});

describe("代入の2段階表示", () => {
  it("新しい変数は『作る』→『初期化』の2フレーム", () => {
    const { frames } = compile(`x = 5`);
    const target = frames.find((f) => f.animation?.type === "AssignTarget")!;
    expect(target.animation).toMatchObject({ name: "x", isNew: true });
    expect(target.message).toContain("新しく作ります");
    expect(target.variables.x).toBeUndefined(); // この時点ではまだ無い
    const commit = frames.find((f) => f.animation?.type === "VariableAssignment")!;
    expect(commit.message).toContain("初期化します");
    expect(commit.variables.x).toBe(5);
  });
  it("既存の変数は『代入先』→『代入』で値が変わる", () => {
    const { frames } = compile(`x = 1\nx = 9`);
    const targets = frames.filter((f) => f.animation?.type === "AssignTarget");
    // 2回目の代入先フレームでは isNew=false、まだ値は 1 のまま
    const second = targets[1];
    expect(second.animation).toMatchObject({ name: "x", isNew: false });
    expect(second.variables.x).toBe(1);
  });
  it("a = b は『b を参照』→『代入先 a』→『a に代入』の順", () => {
    const { frames } = compile(`b = 5\na = b`);
    const read = frames.findIndex(
      (f) => f.animation?.type === "VariableRead" && f.animation.name === "b"
    );
    const target = frames.findIndex((f) => f.animation?.type === "AssignTarget" && f.animation.name === "a");
    const commit = frames.findIndex(
      (f) => f.animation?.type === "VariableAssignment" && f.animation.name === "a"
    );
    expect(read).toBeGreaterThanOrEqual(0);
    expect(target).toBeGreaterThan(read);
    expect(commit).toBeGreaterThan(target);
  });
  it("配列要素も『代入先』→『代入』の順", () => {
    const { frames } = compile(`A = [0, 0]\nA[1] = 7`);
    const t = frames.findIndex((f) => f.animation?.type === "ArrayAssignTarget");
    const w = frames.findIndex((f) => f.animation?.type === "ArrayWrite");
    expect(t).toBeGreaterThanOrEqual(0);
    expect(w).toBeGreaterThan(t); // 代入先のあとに書き込み
    expect(frames[t].arrays.A).toEqual([0, 0]); // まだ変わっていない
    expect(frames[w].arrays.A).toEqual([0, 7]);
  });
});

describe("計算・判定の参照ハイライト", () => {
  it("計算が参照する変数を refVars に持つ", () => {
    const src = `a = 3
b = 4
c = a + b`;
    const calc = compile(src).frames.find((f) => f.animation?.type === "Calculation")!
      .animation as { refVars: string[] };
    expect(calc.refVars.sort()).toEqual(["a", "b"]);
  });
  it("判定が参照する配列セルを refCells に持つ", () => {
    const src = `A = [5, 8, 2]
i = 1
もし A[i] > 0 ならば:
  x = 1`;
    const cmp = compile(src).frames.find((f) => f.animation?.type === "Comparison")!
      .animation as { refCells: { name: string; indices: number[] }[]; refVars: string[] };
    expect(cmp.refCells).toContainEqual({ name: "A", indices: [1] });
    expect(cmp.refVars).toContain("i");
  });
});

describe("関数・表示の参照ハイライト", () => {
  it("表示する(x) は変数 x を参照", () => {
    const o = compile(`x = 5\n表示する(x)`).frames.find(
      (f) => f.animation?.type === "Output"
    )!.animation as { refVars: string[] };
    expect(o.refVars).toContain("x");
  });
  it("表示する(A[0]) は配列セルを参照", () => {
    const o = compile(`A = [10, 20]\n表示する(A[0])`).frames.find(
      (f) => f.animation?.type === "Output"
    )!.animation as { refCells: { name: string; indices: number[] }[] };
    expect(o.refCells).toContainEqual({ name: "A", indices: [0] });
  });
  it("要素数(A) は配列全体を参照", () => {
    const calc = compile(`A = [1, 2, 3]\nn = 要素数(A)`).frames.find(
      (f) => f.animation?.type === "VariableAssignment" && f.message.includes("初期化")
    )!.animation as { refArrays: string[] };
    expect(calc.refArrays).toContain("A");
  });
});

describe("添字の変数ハイライト", () => {
  it("A[i] の参照フレームは添字 i も refVars に持つ", () => {
    const src = `A = [10, 20, 30]\ni = 1\nx = A[i]`;
    const read = compile(src).frames.find((f) => f.animation?.type === "ArrayRead")!
      .animation as { indices: number[]; refVars: string[] };
    expect(read.indices).toEqual([1]);
    expect(read.refVars).toContain("i");
  });
  it("表示する(A[i]) の参照フレームも添字 i を持つ", () => {
    const src = `A = [10, 20]\ni = 0\n表示する(A[i])`;
    const read = compile(src).frames.find((f) => f.animation?.type === "ArrayRead")!
      .animation as { refVars: string[] };
    expect(read.refVars).toContain("i");
  });
});

describe("配列の表示", () => {
  it("表示する(A) で配列全体を出力する", () => {
    const src = `A = [10, 99, 30]
表示する(A)`;
    expect(last(compile(src).frames).output).toEqual(["[10, 99, 30]"]);
  });
  it("2次元配列も表示できる", () => {
    const src = `A = [[1, 2], [3, 4]]
表示する(A)`;
    expect(last(compile(src).frames).output).toEqual(["[[1, 2], [3, 4]]"]);
  });
});

describe("プリセット相当のアルゴリズム", () => {
  it("二分探索で位置を見つける", () => {
    const src = `A = [2, 5, 8, 12, 16, 23, 38, 56]
target = 23
lo = 0
hi = 要素数(A) - 1
kotae = -1
lo <= hi の間繰り返す:
  mid = (lo + hi) ÷ 2
  もし A[mid] == target ならば:
    kotae = mid
    lo = hi + 1
  そうでなくもし A[mid] < target ならば:
    lo = mid + 1
  そうでなければ:
    hi = mid - 1
表示する(kotae)`;
    expect(last(compile(src).frames).output).toEqual(["5"]);
  });
  it("バブルソートで整列する", () => {
    const src = `A = [5, 2, 4, 1, 3]
n = 要素数(A)
i を 0 から n - 2 まで 1 ずつ増やしながら繰り返す:
  j を 0 から n - 2 - i まで 1 ずつ増やしながら繰り返す:
    もし A[j] > A[j + 1] ならば:
      tmp = A[j]
      A[j] = A[j + 1]
      A[j + 1] = tmp`;
    expect(finalState(compile(src).frames).arrays.A).toEqual([1, 2, 3, 4, 5]);
  });
  it("度数分布を集計する", () => {
    const src = `data = [2, 5, 2, 8, 5, 2, 8, 8, 5, 2]
count = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
i を 0 から 要素数(data) - 1 まで 1 ずつ増やしながら繰り返す:
  atai = data[i]
  count[atai] = count[atai] + 1
表示する(count)`;
    expect(last(compile(src).frames).output).toEqual([
      "[0, 0, 4, 0, 0, 3, 0, 0, 3, 0]",
    ]);
  });
});

describe("全プリセットがエラーなく実行できる", () => {
  for (const s of ALL_BUILTIN_SAMPLES) {
    it(`${s.category} / ${s.title}`, () => {
      // 穴埋めはマーカーを含むので、正解を埋めた版で実行できることを確かめる
      // 問題ごとに添字基準（arrayBase）が指定されていれば尊重する
      expect(compile(answerSource(s), s.arrayBase ?? 0).error).toBeUndefined();
    });
  }
});

describe("模擬問題（第3問）は正解を埋めると想定の出力になる", () => {
  // 「エラーなく実行できる」だけでは穴埋めの正解ロジックを検証できないため、
  // 各大問の要になる問の出力を確認する（模擬1=集計/最多、模擬2=待ち時間、模擬3=総当たり）。
  const outOf = (id: string) => {
    const s = ALL_BUILTIN_SAMPLES.find((x) => x.id === id)!;
    const { frames, error } = compile(answerSource(s), s.arrayBase ?? 1);
    expect(error).toBeUndefined();
    return last(frames).output.join(" ");
  };

  it("模擬1問2: 得票集計 Count = [1, 4, 1, 4]", () => {
    expect(outOf("mock1-q2")).toContain("[1, 4, 1, 4]");
  });
  it("模擬1問3: 当選は候補2・得票数4", () => {
    const out = outOf("mock1-q3");
    expect(out).toContain("当選は候補2");
    expect(out).toContain("得票数4");
  });
  it("模擬2問2: 各客の待ち時間 Wait = [0, 4, 6, 11, 14]", () => {
    expect(outOf("mock2-q2")).toContain("[0, 4, 6, 11, 14]");
  });
  it("模擬2問3: レジ3台での最大待ち時間は5", () => {
    expect(outOf("mock2-q3")).toContain("最大待ち時間5");
  });
  it("模擬3問2: 各チームの勝ち数 Win = [2, 2, 2, 0]", () => {
    expect(outOf("mock3-q2")).toContain("[2, 2, 2, 0]");
  });
  it("模擬3問3: 最多勝ち数2・該当チーム数3（三つどもえ）", () => {
    const out = outOf("mock3-q3");
    expect(out).toContain("最多勝ち数2");
    expect(out).toContain("該当チーム数3");
  });
  it("模擬4問2: 380円は7枚", () => {
    expect(outOf("mock4-q2")).toContain("枚数7");
  });
  it("模擬4問3: 釣り銭込みで上手な支払額512・合計枚数5（試作問題型）", () => {
    const out = outOf("mock4-q3");
    expect(out).toContain("上手な支払額512");
    expect(out).toContain("合計枚数5");
  });
  it("模擬5問2: 平均30・真夏日3", () => {
    const out = outOf("mock5-q2");
    expect(out).toContain("平均30");
    expect(out).toContain("真夏日3");
  });
  it("模擬5問3: 平均より高い日数2", () => {
    expect(outOf("mock5-q3")).toContain("平均より高い日数2");
  });
  it("模擬6問2: 評定 [3, 4, 2, 5, 1, 4]", () => {
    expect(outOf("mock6-q2")).toContain("[3, 4, 2, 5, 1, 4]");
  });
  it("模擬6問3: 評価ラベル [B, A, C, S, D, A]（文字列変換表）", () => {
    expect(outOf("mock6-q3")).toContain("[B, A, C, S, D, A]");
  });
  it("模擬6問4: 評定平均(切り上げ)4・評価A", () => {
    const out = outOf("mock6-q4");
    expect(out).toContain("評定平均（端数切り上げ）4");
    expect(out).toContain("評価A");
  });
  it("模擬7問2: 二分探索で位置7", () => {
    expect(outOf("mock7-q2")).toContain("位置7");
  });
  it("模擬7問3: 位置2・比較回数2", () => {
    const out = outOf("mock7-q3");
    expect(out).toContain("位置2");
    expect(out).toContain("比較回数2");
  });
  it("模擬8問2: 降順ソート [60, 52, 49, 45, 38]", () => {
    expect(outOf("mock8-q2")).toContain("[60, 52, 49, 45, 38]");
  });
  it("模擬8問3: 中央値49・範囲22", () => {
    const out = outOf("mock8-q3");
    expect(out).toContain("中央値49");
    expect(out).toContain("範囲22");
  });
  it("模擬9問2: 列ごとの空席 [2, 3, 3]", () => {
    expect(outOf("mock9-q2")).toContain("[2, 3, 3]");
  });
  it("模擬9問3: 最も空いた列2・空席数3", () => {
    const out = outOf("mock9-q3");
    expect(out).toContain("最も空いた列2");
    expect(out).toContain("空席数3");
  });
  it("模擬10問2: 日数6・閲覧数24300", () => {
    const out = outOf("mock10-q2");
    expect(out).toContain("日数6");
    expect(out).toContain("閲覧数24300");
  });
  it("模擬10問3: 累計36400・日数6", () => {
    const out = outOf("mock10-q3");
    expect(out).toContain("累計36400");
    expect(out).toContain("日数6");
  });
});

describe("エラー処理", () => {
  it("未定義変数で行番号付きエラー", () => {
    const { error } = compile(`x = y + 1`);
    expect(error?.line).toBe(1);
    expect(error?.message).toContain("未定義");
  });
  it("構文エラーで行番号付きエラー", () => {
    const { error } = compile(`x = `);
    expect(error).toBeDefined();
    expect(error?.line).toBe(1);
  });
  it("0除算エラー", () => {
    const { error } = compile(`x = 1 ÷ 0`);
    expect(error?.message).toContain("0で割る");
  });
  it("無限ループは停止する", () => {
    const src = `x = 0
x < 5 の間繰り返す:
  y = 1`;
    const { error } = compile(src);
    expect(error?.message).toContain("無限ループ");
  });
});
