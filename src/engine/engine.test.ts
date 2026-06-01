import { describe, it, expect } from "vitest";
import { compile } from "./index";
import { ExecutionFrame } from "../types";
import { SAMPLES } from "../samples";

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
  for (const s of SAMPLES) {
    it(`${s.category} / ${s.title}`, () => {
      expect(compile(s.source).error).toBeUndefined();
    });
  }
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
