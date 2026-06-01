// 初期搭載するプリセット（現行「共通テスト用プログラム表記」）。
// 初心者 → 共通テスト水準へ段階的に学べるよう category（ステージ）で分類する。
export interface Sample {
  id: string;
  category: string; // プルダウンのグループ見出し
  title: string;
  description: string;
  source: string;
}

export const SAMPLES: Sample[] = [
  // ===== 0. はじめの一歩 =====
  {
    id: "s0-hello",
    category: "0. はじめの一歩",
    title: "出力してみる",
    description: "表示する で画面に出す",
    source: `表示する("はじめてのプログラム")
表示する(2025)`,
  },
  {
    id: "s0-var",
    category: "0. はじめの一歩",
    title: "変数と代入",
    description: "値を入れ物（変数）にしまう",
    source: `x = 5
表示する(x)
x = 8
表示する(x)`,
  },
  {
    id: "s0-arith",
    category: "0. はじめの一歩",
    title: "四則演算",
    description: "+ - × ÷ %（÷ は整数の商）",
    source: `a = 7
b = 3
表示する(a + b)
表示する(a - b)
表示する(a × b)
表示する(a ÷ b)
表示する(a % b)`,
  },
  {
    id: "s0-update",
    category: "0. はじめの一歩",
    title: "変数の更新",
    description: "同じ変数を計算して入れ直す",
    source: `x = 3
y = 5
x = x + y
表示する(x)`,
  },

  // ===== 1. 条件分岐 =====
  {
    id: "s1-even",
    category: "1. 条件分岐",
    title: "偶数か奇数か",
    description: "もし〜ならば / そうでなければ",
    source: `n = 8
もし n % 2 == 0 ならば:
  表示する("偶数")
そうでなければ:
  表示する("奇数")`,
  },
  {
    id: "s1-pass",
    category: "1. 条件分岐",
    title: "合格判定",
    description: "比較で分岐する",
    source: `tokuten = 72
もし tokuten >= 60 ならば:
  表示する("合格")
そうでなければ:
  表示する("不合格")`,
  },
  {
    id: "s1-grade",
    category: "1. 条件分岐",
    title: "成績をつける（多分岐）",
    description: "そうでなくもし で3つ以上に分ける",
    source: `tokuten = 75
もし tokuten >= 80 ならば:
  表示する("A")
そうでなくもし tokuten >= 60 ならば:
  表示する("B")
そうでなければ:
  表示する("C")`,
  },
  {
    id: "s1-leap",
    category: "1. 条件分岐",
    title: "うるう年か（and / or）",
    description: "複数の条件を組み合わせる",
    source: `y = 2024
もし y % 4 == 0 and y % 100 != 0 ならば:
  表示する("うるう年")
そうでなくもし y % 400 == 0 ならば:
  表示する("うるう年")
そうでなければ:
  表示する("平年")`,
  },

  // ===== 2. 繰り返し (for) =====
  {
    id: "s2-count",
    category: "2. 繰り返し (for)",
    title: "1から5まで表示",
    description: "回数を決めて繰り返す",
    source: `i を 1 から 5 まで 1 ずつ増やしながら繰り返す:
  表示する(i)`,
  },
  {
    id: "s2-sum",
    category: "2. 繰り返し (for)",
    title: "1から10までの合計",
    description: "変数にためていく（累積）",
    source: `gokei = 0
i を 1 から 10 まで 1 ずつ増やしながら繰り返す:
  gokei = gokei + i
表示する(gokei)`,
  },
  {
    id: "s2-fact",
    category: "2. 繰り返し (for)",
    title: "階乗 5!",
    description: "かけ算でためていく",
    source: `kaijo = 1
i を 1 から 5 まで 1 ずつ増やしながら繰り返す:
  kaijo = kaijo × i
表示する(kaijo)`,
  },
  {
    id: "s2-down",
    category: "2. 繰り返し (for)",
    title: "カウントダウン",
    description: "減らしながら繰り返す",
    source: `i を 5 から 1 まで 1 ずつ減らしながら繰り返す:
  表示する(i)
表示する("発射")`,
  },

  // ===== 3. 繰り返し (while) =====
  {
    id: "s3-double",
    category: "3. 繰り返し (while)",
    title: "100を超えるまで2倍",
    description: "条件が成り立つ間くり返す",
    source: `x = 1
kaisu = 0
x < 100 の間繰り返す:
  x = x × 2
  kaisu = kaisu + 1
表示する(x)
表示する(kaisu)`,
  },
  {
    id: "s3-gcd",
    category: "3. 繰り返し (while)",
    title: "最大公約数（ユークリッドの互除法）",
    description: "余り % をくり返し使う",
    source: `a = 48
b = 36
b != 0 の間繰り返す:
  amari = a % b
  a = b
  b = amari
表示する(a)`,
  },
  {
    id: "s3-dice",
    category: "3. 繰り返し (while)",
    title: "サイコロを振る",
    description: "乱数で 1〜6 を1つ得る",
    source: `me = 乱数(1, 6)
表示する(me)`,
  },
  {
    id: "s3-until",
    category: "3. 繰り返し (while)",
    title: "当たりが出るまで",
    description: "乱数 × while × カウント",
    source: `kaisu = 0
atari = 0
atari == 0 の間繰り返す:
  kaisu = kaisu + 1
  atari = 乱数(0, 1)
表示する(kaisu)`,
  },

  // ===== 4. 配列 =====
  {
    id: "s4-basic",
    category: "4. 配列",
    title: "配列の基本",
    description: "作る・参照する・書きかえる",
    source: `A = [10, 20, 30]
表示する(A[0])
A[1] = 99
表示する(A)`,
  },
  {
    id: "s4-scan",
    category: "4. 配列",
    title: "全部の要素を表示",
    description: "要素数 を使って端から走査",
    source: `A = [3, 1, 4, 1, 5]
i を 0 から 要素数(A) - 1 まで 1 ずつ増やしながら繰り返す:
  表示する(A[i])`,
  },
  {
    id: "s4-sum",
    category: "4. 配列",
    title: "合計と平均",
    description: "走査しながら合計し平均を出す",
    source: `A = [12, 7, 25, 3, 18]
gokei = 0
i を 0 から 要素数(A) - 1 まで 1 ずつ増やしながら繰り返す:
  gokei = gokei + A[i]
heikin = gokei ÷ 要素数(A)
表示する(gokei)
表示する(heikin)`,
  },
  {
    id: "s4-max",
    category: "4. 配列",
    title: "最大値を探す",
    description: "今までの最大と比べて更新する",
    source: `A = [12, 7, 25, 3, 18]
saidai = A[0]
i を 1 から 要素数(A) - 1 まで 1 ずつ増やしながら繰り返す:
  もし A[i] > saidai ならば:
    saidai = A[i]
表示する(saidai)`,
  },

  // ===== 5. 探索 =====
  {
    id: "s5-linear",
    category: "5. 探索",
    title: "線形探索",
    description: "端から順に目的の値を探す",
    source: `A = [4, 8, 15, 16, 23, 42]
target = 15
mitsuketa = -1
i を 0 から 要素数(A) - 1 まで 1 ずつ増やしながら繰り返す:
  もし A[i] == target ならば:
    mitsuketa = i
表示する(mitsuketa)`,
  },
  {
    id: "s5-binary",
    category: "5. 探索",
    title: "二分探索",
    description: "ソート済み配列を半分ずつ絞る",
    source: `A = [2, 5, 8, 12, 16, 23, 38, 56]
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
表示する(kotae)`,
  },

  // ===== 6. 整列 =====
  {
    id: "s6-swap",
    category: "6. 整列",
    title: "値の交換",
    description: "一時変数 tmp で2つを入れ替える",
    source: `a = 3
b = 5
tmp = a
a = b
b = tmp
表示する(a)
表示する(b)`,
  },
  {
    id: "s6-bubble",
    category: "6. 整列",
    title: "バブルソート",
    description: "となり同士を比べて入れ替える",
    source: `A = [5, 2, 4, 1, 3]
n = 要素数(A)
i を 0 から n - 2 まで 1 ずつ増やしながら繰り返す:
  j を 0 から n - 2 - i まで 1 ずつ増やしながら繰り返す:
    もし A[j] > A[j + 1] ならば:
      tmp = A[j]
      A[j] = A[j + 1]
      A[j + 1] = tmp
表示する(A)`,
  },

  // ===== 7. 2次元配列 =====
  {
    id: "s7-basic",
    category: "7. 2次元配列",
    title: "2次元配列の合計",
    description: "二重ループで全マスをたどる",
    source: `A = [[1, 2, 3], [4, 5, 6]]
gokei = 0
i を 0 から 1 まで 1 ずつ増やしながら繰り返す:
  j を 0 から 2 まで 1 ずつ増やしながら繰り返す:
    gokei = gokei + A[i][j]
表示する(gokei)`,
  },
  {
    id: "s7-rowsum",
    category: "7. 2次元配列",
    title: "行ごとの合計",
    description: "外側ループごとに集計をリセット",
    source: `A = [[1, 2, 3], [4, 5, 6]]
i を 0 から 1 まで 1 ずつ増やしながら繰り返す:
  gokei = 0
  j を 0 から 2 まで 1 ずつ増やしながら繰り返す:
    gokei = gokei + A[i][j]
  表示する(gokei)`,
  },
  {
    id: "s7-table",
    category: "7. 2次元配列",
    title: "点数表の教科別合計",
    description: "要素数 で行数・列数を求めて集計",
    source: `tokuten = [[80, 90], [70, 60], [100, 85]]
ninzu = 要素数(tokuten)
kyoka = 要素数(tokuten[0])
j を 0 から kyoka - 1 まで 1 ずつ増やしながら繰り返す:
  gokei = 0
  i を 0 から ninzu - 1 まで 1 ずつ増やしながら繰り返す:
    gokei = gokei + tokuten[i][j]
  表示する(gokei)`,
  },

  // ===== 8. 総合問題 =====
  {
    id: "s8-freq",
    category: "8. 総合問題",
    title: "度数分布（集計）",
    description: "配列を数えるカウンタとして使う",
    source: `data = [2, 5, 2, 8, 5, 2, 8, 8, 5, 2]
count = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
i を 0 から 要素数(data) - 1 まで 1 ずつ増やしながら繰り返す:
  atai = data[i]
  count[atai] = count[atai] + 1
表示する(count)`,
  },

  // ===== 自由 =====
  {
    id: "blank",
    category: "自由",
    title: "空白（最初から書く）",
    description: "空のコードから自由に書き始める",
    source: "",
  },
];

// プルダウンの optgroup 用に category 順（出現順）でまとめる
export const SAMPLE_GROUPS: { category: string; samples: Sample[] }[] = (() => {
  const order: string[] = [];
  const map = new Map<string, Sample[]>();
  for (const s of SAMPLES) {
    if (!map.has(s.category)) {
      map.set(s.category, []);
      order.push(s.category);
    }
    map.get(s.category)!.push(s);
  }
  return order.map((category) => ({ category, samples: map.get(category)! }));
})();

export const DEFAULT_SOURCE = SAMPLES[0].source;
