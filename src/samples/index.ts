// 初期搭載するプリセット（現行「共通テスト用プログラム表記」）。
// 初心者 → 共通テスト水準へ段階的に学べるよう category（ステージ）で分類する。
// 穴埋め問題の空欄1つ分（選択肢と正解）
export interface Blank {
  label: string; // 例: "空欄1"
  options: string[]; // 選択肢テキスト（①②③…の順）
  answer?: number; // 正解の選択肢番号（0始まり・任意）
  no?: number; // source 中のマーカー番号＆表示番号（未指定なら配列index+1）。
  // 前半で答えた空欄を確定値にした後半で、残りを PDF と同じ【4】【5】等で見せるために使う。
}

export interface Sample {
  id: string;
  category: string; // プルダウンのグループ見出し
  title: string;
  description: string;
  source: string;
  arrayBase?: 0 | 1; // この問題での添字基準（未指定なら現在のUI設定を尊重）
  leadText?: string; // 問題のリード文（改行保持。実行/編集画面に表示）
  blanks?: Blank[]; // 穴埋めの選択肢（source には正解を埋めてある）
  answer?: string; // 解答・解説（教員が任意で開示）
  note?: string; // 補足（「外部からの入力」を固定値にした等）
  // 学習コース用の解説（初学者向け）。leadText と違い、構造化して常時表示する。
  explain?: {
    intro?: string; // この問題で学ぶこと（1〜2文）
    points?: string[]; // コードのしくみ（箇条書き）
    tryIt?: string; // ためしてみよう（コードを書きかえて試す誘導）
  };
}

// 1ファイルにまとめて配布・読み込みする問題集の形式
export interface ProblemSet {
  format: "coding-sim-problemset";
  version: 1;
  title: string;
  problems: Sample[];
}

export const SAMPLES: Sample[] = [
  // ===== 0. はじめの一歩 =====
  {
    id: "s0-hello",
    category: "0. はじめの一歩",
    title: "出力してみる",
    description: "表示する で画面に出す",
    explain: {
      intro:
        '「表示する(...)」は、かっこの中の値を画面（下の「表示」欄）に出す命令です。まずは文字と数を出してみましょう。',
      points: [
        '文字は "..." で囲む（ダブルクォート）。囲まないと変数や命令とみなされます。',
        "2025 のような数は、囲まずにそのまま書けます。",
        "上の行から順に1行ずつ実行されます。▶ で1ステップずつ進めて確かめよう。",
      ],
      tryIt: '3行目に 表示する("あなたの名前") を足して実行し、どう出るか見てみよう。',
    },
    source: `表示する("はじめてのプログラム")
表示する(2025)`,
  },
  {
    id: "s0-var",
    category: "0. はじめの一歩",
    title: "変数と代入",
    description: "値を入れ物（変数）にしまう",
    explain: {
      intro:
        "変数は値を入れておく「箱」です。= で箱に値を入れます（これを代入といいます）。",
      points: [
        "x = 5 は「x という箱に 5 を入れる」。数学の「等しい」ではありません。",
        "同じ箱に入れ直すと、前の値は上書きされます（x = 8）。",
        "表示する(x) は、そのときの箱の中身を出します。",
      ],
      tryIt:
        "x = 8 を x = x + 10 に変えると、2回目の表示は何になる？予想してから実行しよう。",
    },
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
    explain: {
      intro:
        "数の計算は + - × ÷ % でできます。とくに ÷ は「整数の商（あまりは切り捨て）」なので注意しましょう。",
      points: [
        "× はかけ算、÷ は割り算の商（7 ÷ 3 → 2）。",
        "% はあまり（7 % 3 → 1）。",
        "小数の割り算がほしいときは / を使う（7 / 3 → 2.33…）。",
      ],
      tryIt:
        "a を 10、b を 4 に変えて、÷ と % がそれぞれいくつになるか確かめよう。",
    },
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
    explain: {
      intro:
        "x = x + y のように、自分の今の値を使って計算し、同じ箱に入れ直すのが「更新」です。ループでよく使います。",
      points: [
        "右側の x + y を先に計算してから、左の x に入れ直します。",
        "だから x = x + y は「x を y のぶんだけ増やす」意味になります。",
      ],
      tryIt:
        "x = x + y の下に x = x × 2 を足すと、最後の x はいくつになる？",
    },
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
    explain: {
      intro:
        "「もし〜ならば:」で条件によって処理を分けます。条件が成り立てば上のブロック、成り立たなければ そうでなければ のブロックを実行します。",
      points: [
        "n % 2 == 0 は「2で割ったあまりが0」＝偶数、という条件。",
        "== は「等しいか？」の比較。代入の = とは別物です。",
        "「:」の下の字下げ（インデント）が、そのブロックの範囲です。",
      ],
      tryIt: "n を 7 に変えると、どちらのブロックが実行される？",
    },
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
    explain: {
      intro: "数の大小を比べて分岐します。>= は「以上」を表します。",
      points: [
        "tokuten >= 60 が成り立てば「合格」を表示します。",
        "比較には > < >= <= == != が使えます。",
      ],
      tryIt:
        "合格ラインを 80 に変える（>= 80）と、72点は合格？不合格？",
    },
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
    explain: {
      intro:
        "そうでなくもし を使うと3つ以上に枝分かれできます。上から順にチェックし、最初に当てはまった1つだけを実行します。",
      points: [
        "まず >= 80 を判定 → ダメなら >= 60 → どれもダメなら そうでなければ。",
        "順番が大切。条件は上から順に確認されます。",
      ],
      tryIt:
        "tokuten を 60 や 59 にして、B と C の境目を確かめよう。",
    },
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
    explain: {
      intro:
        "and（かつ）や or（または）で、複数の条件をひとつにまとめられます。",
      points: [
        "and は「両方成り立つ」とき真。y % 4 == 0 and y % 100 != 0。",
        "not は条件の真偽を反転します。日本語の かつ / または も使えます。",
      ],
      tryIt:
        "y を 1900 や 2000 に変えて、うるう年判定が変わるのを見よう。",
    },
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
    explain: {
      intro:
        "決まった回数くり返すには「〜ずつ増やしながら繰り返す:」を使います。",
      points: [
        "i を 1 から 5 まで … は、i が 1, 2, 3, 4, 5 と変化します。",
        "毎回 i の値が1ずつ増え、下のブロックが実行されます。",
      ],
      tryIt:
        "「5 まで」を「10 まで」に、「1 ずつ」を「2 ずつ」に変えるとどうなる？",
    },
    source: `i を 1 から 5 まで 1 ずつ増やしながら繰り返す:
  表示する(i)`,
  },
  {
    id: "s2-sum",
    category: "2. 繰り返し (for)",
    title: "1から10までの合計",
    description: "変数にためていく（累積）",
    explain: {
      intro:
        "合計用の箱を0で用意し、ループで少しずつ足していく「累積」の型です。とてもよく使います。",
      points: [
        "gokei = 0 で入れ物を空にします（初期化）。",
        "毎回 gokei = gokei + i で i を加えます。",
        "ループが終わってから、最後に1回だけ表示します。",
      ],
      tryIt:
        "gokei = 0 を gokei = 100 にすると、答えはいくつになる？",
    },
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
    explain: {
      intro:
        "合計と同じ「ためる」型ですが、足す代わりに かける版です。かけ算の初期値は 1 にします。",
      points: [
        "kaijo = 1 から始めます（0 だと全部0になってしまいます）。",
        "kaijo = kaijo × i を i = 1〜5 でくり返します。",
      ],
      tryIt:
        "kaijo の初期値を 0 にすると答えがどうなるか試して、なぜ 1 で始めるのか考えよう。",
    },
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
    explain: {
      intro: "「〜ずつ減らしながら繰り返す:」で数を減らせます。",
      points: [
        "i を 5 から 1 まで 1 ずつ減らす → 5, 4, 3, 2, 1。",
        'ループの外の 表示する("発射") は、最後に1回だけ実行されます。',
      ],
      tryIt:
        "「1 まで」を「0 まで」に変えると、発射の前にいくつ表示される？",
    },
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
    explain: {
      intro:
        "回数が決まっていないときは「〜の間繰り返す:」（条件が真の間くり返す）を使います。",
      points: [
        "x < 100 が成り立つ間、x を2倍し続けます。",
        "kaisu は何回くり返したかを数えるカウンタです。",
        "条件が偽になった瞬間、ループを抜けます。",
      ],
      tryIt:
        "「< 100」を「< 1000」に変えると、kaisu は何回になる？",
    },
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
    explain: {
      intro:
        "あまり % をくり返し使って最大公約数を求める、有名な「ユークリッドの互除法」です。",
      points: [
        "a を b で割ったあまりを求め、a←b、b←あまり と入れ替えます。",
        "b が 0 になったら、そのときの a が答えです。",
      ],
      tryIt:
        "a=48, b=36 を a=60, b=48 に変えて、答えが変わるのを確かめよう。",
    },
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
    explain: {
      intro: "乱数(1, 6) は 1〜6 のどれかをランダムに1つ返します。",
      points: [
        "乱数(最小, 最大) は、その範囲の整数を返します。",
        "実行するたびに結果が変わることがあります。",
      ],
      tryIt:
        "乱数(1, 6) を 乱数(1, 100) に変えて、何度か実行してみよう。",
    },
    source: `me = 乱数(1, 6)
表示する(me)`,
  },
  {
    id: "s3-until",
    category: "3. 繰り返し (while)",
    title: "当たりが出るまで",
    description: "乱数 × while × カウント",
    explain: {
      intro:
        "乱数と while を組み合わせて、「当たり(1)が出るまで」くり返し、その回数を数えます。",
      points: [
        "atari == 0 の間くり返します。",
        "毎回 kaisu を増やし、乱数(0, 1) を引く。1が出たら終了します。",
      ],
      tryIt:
        "何度か実行して、kaisu の回数が毎回変わることを確かめよう。",
    },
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
    explain: {
      intro:
        "配列は番号つきの箱が並んだものです。[10, 20, 30] の要素は A[0], A[1], A[2] で取り出せます（この画面は0始まり）。",
      points: [
        "A[0] は先頭の要素（この設定では 0 番目）。",
        "A[1] = 99 で、1番目の箱だけを書きかえます。",
        "表示する(A) は配列全体を出します。",
      ],
      tryIt:
        "A[1] = 99 を A[2] = 0 に変えると、最後の配列はどうなる？",
    },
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
    explain: {
      intro:
        "要素数(A) で個数を調べ、0 から 要素数−1 までループして端から全部たどります。",
      points: [
        "添字 i を 0〜要素数-1 で回すのが「走査」の定石です。",
        "A[i] で i 番目の要素を順に読みます。",
      ],
      tryIt:
        "配列 A に数を1つ足して [3, 1, 4, 1, 5, 9] にすると、表示が自動で増えるのを見よう（要素数 を使っているから）。",
    },
    source: `A = [3, 1, 4, 1, 5]
i を 0 から 要素数(A) - 1 まで 1 ずつ増やしながら繰り返す:
  表示する(A[i])`,
  },
  {
    id: "s4-sum",
    category: "4. 配列",
    title: "合計と平均",
    description: "走査しながら合計し平均を出す",
    explain: {
      intro:
        "配列を走査しながら合計し、最後に個数で割って平均を出します。",
      points: [
        "gokei に A[i] を1つずつ足していきます。",
        "heikin = gokei ÷ 要素数(A)。÷ は整数の商なので、平均は切り捨てになります。",
      ],
      tryIt:
        "÷ を / に変えると、平均の表示がどう変わる？（小数になります）",
    },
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
    explain: {
      intro:
        "「今までの最大」を覚えておき、より大きい値が来たら更新していきます。",
      points: [
        "最初の要素 A[0] を、仮の最大 saidai にします。",
        "A[i] > saidai なら saidai を入れ替えます。",
      ],
      tryIt: "「>」を「<」に変えると、何を探すプログラムになる？",
    },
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
    explain: {
      intro: "端から順に見ていき、目的の値と同じ位置を探します。",
      points: [
        "mitsuketa = -1 は「まだ見つかっていない」印です。",
        "A[i] == target のとき、その位置 i を記録します。",
      ],
      tryIt:
        "target を 99（配列にない数）に変えると、結果はいくつ？（-1 のまま）",
    },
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
    explain: {
      intro:
        "ソート済みの配列なら、真ん中と比べて探す範囲を毎回半分に絞れます。とても速い探索です。",
      points: [
        "lo, hi で探索範囲の両端を持ち、mid はその真ん中です。",
        "A[mid] と target を比べ、大きい / 小さいで lo か hi を動かします。",
      ],
      tryIt:
        "target を 12 に変えて、何ステップで見つかるか数えよう（線形探索より少ないはず）。",
    },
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
    explain: {
      intro:
        "2つの変数の中身を入れ替えるには、一時変数 tmp が必要です。",
      points: [
        "いきなり a = b, b = a とすると、両方 b になってしまいます。",
        "tmp に a を退避 → a に b → b に tmp、の3手順で入れ替えます。",
      ],
      tryIt:
        "tmp を使わず a = b, b = a にすると失敗するのを、実行して確かめよう。",
    },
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
    explain: {
      intro:
        "となり同士を比べ、大きい方を後ろへ送るのをくり返して並べ替えます。",
      points: [
        "内側ループで隣り合う A[j] と A[j+1] を比較・交換します。",
        "1周ごとに、一番大きい値が右端に確定していきます。",
      ],
      tryIt: "「>」を「<」に変えると、昇順・降順どちらに並ぶ？",
    },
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
    explain: {
      intro:
        "2次元配列は表（行と列）です。A[i][j] で i 行 j 列の値を指します。二重ループで全マスをたどります。",
      points: [
        "外側の i が行、内側の j が列に対応します。",
        "すべての A[i][j] を gokei に足していきます。",
      ],
      tryIt:
        "表に3行目 [7, 8, 9] を足して [[1,2,3],[4,5,6],[7,8,9]] にし、外側ループを「0 から 2 まで」に変えて合計を出そう。",
    },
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
    explain: {
      intro:
        "外側ループの中で gokei を毎回0に戻すと、行ごとの小計が出せます。",
      points: [
        "gokei = 0 を、内側ループの前（外側ループの中）に置くのがポイントです。",
        "各行の終わりで 表示する(gokei) します。",
      ],
      tryIt:
        "gokei = 0 の行を外側ループの外（一番上）に移すと、結果がどう変わる？",
    },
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
    explain: {
      intro:
        "要素数(tokuten) で人数、要素数(tokuten[0]) で教科数を求め、教科ごと（列ごと）に合計します。",
      points: [
        "外側が教科 j、内側が人 i の順（列を固定して縦に足す）です。",
        "i と j の役割を取り違えないよう注意しましょう。",
      ],
      tryIt:
        "3人目の点数 [100, 85] を [50, 40] に変えて、各教科の合計が変わるのを見よう。",
    },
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
    explain: {
      intro:
        "「値そのものを添字に使う」テクニックです。count[値] を1増やすと、各値が何回出たかを数えられます。",
      points: [
        "count は 0〜9 の出た回数を入れる、10個の箱です。",
        "count[atai] = count[atai] + 1 で、該当の箱だけを増やします。",
      ],
      tryIt:
        "data の末尾に 9 を足すと、count の一番後ろが 1 になるのを確かめよう。",
    },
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
    explain: {
      intro:
        "好きなコードを自由に書いて実行してみましょう。上の「問題を選ぶ」から例を読み込むこともできます。",
      points: [
        "* は入力すると自動で × に、/ は ÷ に変わります。",
        "迷ったら他の問題を開き、コードを少し書きかえて試すのがおすすめです。",
      ],
    },
  },
];

// 問題の束（学習コース／問題集）を表すカタログ。
// 学習プリセットと問題集を「同じ配列に混ぜない」ための単位。UIはカタログを切り替えて表示する。
export interface Catalog {
  id: string;
  kind: "lesson" | "problemset"; // 学習プリセット / 問題集
  title: string; // カタログ選択に出す名前
  builtin: boolean; // 同梱（true）か、ユーザーが読み込んだ（false）か
  samples: Sample[];
}

// 学習コース（0〜8＋自由）。従来ハードコードしていた SAMPLES がそのまま中身。
export const LESSON_CATALOG: Catalog = {
  id: "lesson",
  kind: "lesson",
  title: "学習コース",
  builtin: true,
  samples: SAMPLES,
};

// PDF「共通テスト情報 特別講座」をまとめた問題集を内蔵カタログとして取り込む。
// course.json は scripts/gen-course.mjs が生成する原本（同じ内容を presets/ にも書き出す）。
// ※ 学習コースとは別カタログにするため、SAMPLES には push しない（プルダウンで混ざらない）。
import courseData from "./course.json";
const COURSE = courseData as ProblemSet;
export const COURSE_CATALOG: Catalog = {
  id: "course",
  kind: "problemset",
  title: COURSE.title,
  builtin: true,
  samples: COURSE.problems,
};

// 共通テスト第3問を模した「模擬問題」カタログ群（1カタログ＝大問1つ）。
// scripts/gen-mocks.mjs が生成する原本（同じ内容を presets/ にも書き出す）。
// 学習コース・特別講座とは別カタログにして、プルダウンで混ざらないようにする。
import mock1Data from "./mock1.json";
import mock2Data from "./mock2.json";
import mock3Data from "./mock3.json";
import mock4Data from "./mock4.json";
import mock5Data from "./mock5.json";
import mock6Data from "./mock6.json";
import mock7Data from "./mock7.json";
import mock8Data from "./mock8.json";
import mock9Data from "./mock9.json";
import mock10Data from "./mock10.json";
const MOCK_SETS = [
  mock1Data,
  mock2Data,
  mock3Data,
  mock4Data,
  mock5Data,
  mock6Data,
  mock7Data,
  mock8Data,
  mock9Data,
  mock10Data,
] as ProblemSet[];
export const MOCK_CATALOGS: Catalog[] = MOCK_SETS.map((set, i) => ({
  id: `mock${i + 1}`,
  kind: "problemset",
  title: set.title,
  builtin: true,
  samples: set.problems,
}));

// 同梱カタログ（学習コース → 特別講座 → 模擬問題1〜3）。読み込んだ問題集はこの後ろに足される。
export const BUILTIN_CATALOGS: Catalog[] = [
  LESSON_CATALOG,
  COURSE_CATALOG,
  ...MOCK_CATALOGS,
];

// テスト・全問実行チェック用に、同梱の全問題を平坦化したビュー。
export const ALL_BUILTIN_SAMPLES: Sample[] = BUILTIN_CATALOGS.flatMap(
  (c) => c.samples,
);

// プルダウンの optgroup 用に category 順（出現順）でまとめる
export function groupSamples(
  list: Sample[],
): { category: string; samples: Sample[] }[] {
  const order: string[] = [];
  const map = new Map<string, Sample[]>();
  for (const s of list) {
    if (!map.has(s.category)) {
      map.set(s.category, []);
      order.push(s.category);
    }
    map.get(s.category)!.push(s);
  }
  return order.map((category) => ({ category, samples: map.get(category)! }));
}

export const DEFAULT_SOURCE = SAMPLES[0].source;

// ===== 穴埋め（インタラクティブ） =====
// 問題ソース中の空欄は全角マーカー 【1】【2】… で表す。【k】は blanks[k-1] に対応。
// 判定用は非グローバル（状態を持たない）、置換用はグローバルを都度生成する。
const HAS_BLANK_MARKER = /【\d+】/;
const blankMarkerRegex = () => /【(\d+)】/g;

// マーカーを含む穴埋め問題か（含まない従来の blanks は「選択肢の表示のみ」）
export function isInteractiveBlanks(sample: Sample): boolean {
  return !!sample.blanks && HAS_BLANK_MARKER.test(sample.source);
}

// テンプレート中の各 【k】 を、選んだ選択肢のコードに置換する。
// 未選択（null）の空欄は 【k】 のまま残す（＝まだ実行できない目印）。
export function resolveBlanks(
  template: string,
  blanks: Blank[],
  selections: (number | null)[],
): string {
  return template.replace(blankMarkerRegex(), (_m, n: string) => {
    const num = Number(n);
    // マーカー番号 → blanks の位置（no を尊重。未指定なら index+1 なので従来どおり）
    const i = blanks.findIndex((b, idx) => (b.no ?? idx + 1) === num);
    if (i < 0) return `【${n}】`;
    const sel = selections[i];
    if (sel == null || !blanks[i]) return `【${n}】`;
    return blanks[i].options[sel] ?? `【${n}】`;
  });
}

// すべて正解を埋めた実行可能ソース（テスト・答え合わせ・解説実行に使う）。
// 穴埋めでない、または answer 未定義の場合はソースをそのまま返す。
export function answerSource(sample: Sample): string {
  if (!sample.blanks || !HAS_BLANK_MARKER.test(sample.source)) return sample.source;
  const selections = sample.blanks.map((b) => b.answer ?? null);
  return resolveBlanks(sample.source, sample.blanks, selections);
}
