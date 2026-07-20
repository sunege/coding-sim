// PDF「共通テスト情報 特別講座（プログラミング）」の内容を、
// アプリの問題集（ProblemSet）JSON に変換して書き出す生成スクリプト。
//   node scripts/gen-course.mjs
// 出力: src/samples/course.json（アプリ内蔵用） と presets/情報I-特別講座.json（配布用・同一内容）
//
// このファイルが講座内容の唯一の原本。PDF の擬似言語からアプリの表記へ以下を変換済み:
//   ・全角「：“”」→ 半角、乗算「*」→「×」（実数除算のデモだけ「/」を残す）
//   ・「〜の間：」→「〜の間繰り返す:」
//   ・「〜でない」→ 前置の not(...)（「かつ/または」はエンジンが直接対応）
//   ・【外部からの入力】→ 変数への固定代入（入力値ごとに別問題に分割）
//   ・穴埋めは source の空欄を全角マーカー【1】【2】…で表し、選択肢と正解番号を blanks に格納
//     （【k】は blanks[k-1] に対応。UI で選択肢を選ぶとコードに挿入され、正解を全部埋めると実行できる）

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const CAT_KAISETSU = "特別講座 0. 解説とデモ";
const CAT_YOMU = "特別講座 1. コードを読む練習";
const CAT_ANAUME = "特別講座 2. 穴埋め練習";

/** @type {import("../src/samples").Sample[]} */
const problems = [
  // ============ 解説パート（p2–p6） ============
  {
    id: "koza-var",
    category: CAT_KAISETSU,
    title: "解説: 変数と代入",
    description: "「=」は代入。右辺の変数は中身を見る",
    leadText:
      "変数はデータを入れておく箱です。「=」は数学の等号ではなく『右辺の値を左辺の箱に入れる』代入を表します。\nhensu に 5 を入れ、次にその中身に 3 を足して入れ直すと、最後の表示は何になるでしょう。",
    source: `hensu = 5
hensu = hensu + 3
表示する(hensu)`,
    answer: "8（5 に 3 を足して入れ直す）",
  },
  {
    id: "koza-array",
    category: CAT_KAISETSU,
    title: "解説: 配列",
    description: "配列＝変数の集まり。添字で要素を指定",
    arrayBase: 1,
    leadText:
      "配列は同じ名前でまとめた箱の集まり（ロッカーのイメージ）です。添字（ロッカー番号）で要素を指定します。この問題では添字は1から始まります。\nList[2] を書き換え、さらに List[1] に List[1]+List[2] を入れると、配列はどう変化するでしょう。",
    source: `List = [2, 5, 8]
List[2] = 1
List[1] = List[1] + List[2]
表示する(List)`,
    answer: "[3, 1, 8]（List[2]=1 の後、List[1]=2+1=3）",
  },
  {
    id: "koza-enzan",
    category: CAT_KAISETSU,
    title: "解説: 演算（÷ と / の違い）",
    description: "÷ は整数の商、/ は実数の除算",
    leadText:
      "算術・比較・論理の演算を確認します。共通テストでは「÷」を商（整数）の演算子として扱います。/（実数の除算）は 7/2=3.5、÷（商）は 7÷2=3 と結果が異なる点に注意しましょう。\n「a == b でない」は not(a == b) と書きます。",
    source: `a = 7
b = 2
表示する(a / b)
表示する(a ÷ b)
表示する(a % b)
表示する(a == b)
表示する(a != b)
表示する(a > b)
表示する(a <= b)
表示する(not (a == b))`,
    answer: "3.5 / 3 / 1 / 偽 / 真 / 真 / 偽 / 真",
    note: "PDF の「a ÷ b」「a / b」の対比をそのまま実行できます。",
  },
  {
    id: "koza-if",
    category: CAT_KAISETSU,
    title: "解説: 条件分岐",
    description: "もし〜ならば / そうでなくもし / そうでなければ",
    leadText:
      "条件が真のとき、対応する処理を行います。上から順に条件を確認し、どれか一つでも実行したら残りは行わずに分岐を終了します。\na = 15 のとき、b には何が入るでしょう。",
    source: `a = 15
もし a > 20 ならば:
  b = "20より大きい"
そうでなくもし a > 10 ならば:
  b = "10より大きい"
そうでなければ:
  b = "10以下"
表示する(b)`,
    answer: "10より大きい（a>20 は偽、a>10 が真）",
  },
  {
    id: "koza-while",
    category: CAT_KAISETSU,
    title: "解説: 条件繰り返し",
    description: "条件が真の間、処理をくり返す",
    leadText:
      "条件が真である間、対応する処理を何度でもくり返します。a を 1 から始め、a<4 の間 a を表示して 1 ずつ増やすと、何が表示されるでしょう。",
    source: `a = 1
a < 4 の間繰り返す:
  表示する(a)
  a = a + 1`,
    answer: "1 2 3",
  },
  {
    id: "koza-for",
    category: CAT_KAISETSU,
    title: "解説: 順次繰り返し",
    description: "変数を初期値から終了値まで差分ずつ増やす",
    arrayBase: 1,
    leadText:
      "変数を初期値から終了値まで、差分ずつ増やしながらくり返します。i を 1 から 3 まで 2 ずつ増やすと、i は 1, 3 と変化します。Name[i] は何を表示するでしょう。（添字は1から）",
    source: `Name = ["鈴木", "佐藤", "小林"]
ninzu = 3
i を 1 から ninzu まで 2 ずつ増やしながら繰り返す:
  表示する(Name[i])`,
    answer: "鈴木 小林（i=1,3）",
  },

  // ============ 問1 コードを読む練習①（p9） ============
  ...(() => {
    const lead =
      "問1：「計算結果 : 3」と表示されるコードをすべて選べ。配列の添字は1から始まるものとする。\n①〜⑤を1つずつ実行して、出力が 3 になるものを確かめよう。";
    const mk = (n, src, out, ok) => ({
      id: `koza-q1-${n}`,
      category: CAT_YOMU,
      title: `問1-${"①②③④⑤"[n - 1]}`,
      description: `計算結果は 3 になる？（${ok ? "○" : "×"}）`,
      arrayBase: 1,
      leadText: lead,
      source: src,
      answer: `出力は「計算結果：${out}」→ ${ok ? "3 になる（正解の一つ）" : "3 にならない"}`,
    });
    return [
      mk(1, `a = 2\nb = 1\nb = a + b\n表示する("計算結果：", b)`, 3, true),
      mk(2, `a = 2\nb = 3\nb = a\na = b\n表示する("計算結果：", a)`, 2, false),
      mk(3, `Num = [5, 3, 6, 2]\na = Num[3]\n表示する("計算結果：", a)`, 6, false),
      mk(
        4,
        `Num = [5, 3, 6, 2]\nNum[1] = Num[1] - Num[4]\n表示する("計算結果：", Num[1])`,
        3,
        true,
      ),
      mk(
        5,
        `Num = [5, 3, 6, 2]\na = Num[4] + 1\n表示する("計算結果：", Num[a])`,
        6,
        false,
      ),
    ];
  })(),

  // ============ 問2 コードを読む練習②（p10） ============
  {
    id: "koza-q2-a",
    category: CAT_YOMU,
    title: "問2-A（値のコピー）",
    description: "List[3]=List[1] の後どうなる？",
    arrayBase: 1,
    leadText:
      "問2：次のプログラムA・Bを実行したときに画面に出力される表示を答えよ。配列の添字は1から始まる。\nA は一時変数を使わずに List[3] に List[1] を代入している点に注目。",
    source: `List = [8, 3, 6, 2]
List[3] = List[1]
List[1] = List[3]
表示する(List[1])
表示する(List[2])
表示する(List[3])
表示する(List[4])`,
    answer: "8 / 3 / 8 / 2（List[1] は変わらず、List[3] が 8 になる）",
  },
  {
    id: "koza-q2-b",
    category: CAT_YOMU,
    title: "問2-B（tmp で交換）",
    description: "一時変数 tmp を使った値の交換",
    arrayBase: 1,
    leadText:
      "問2-B：一時変数 tmp を使って List[1] と List[3] を交換する。A との違いを見比べよう。配列の添字は1から始まる。",
    source: `List = [8, 3, 6, 2]
tmp = List[3]
List[3] = List[1]
List[1] = tmp
表示する(List[1])
表示する(List[2])
表示する(List[3])
表示する(List[4])`,
    answer: "6 / 3 / 8 / 2（List[1] と List[3] が入れ替わる）",
  },

  // ============ 問3 線形探索（最後の一致・p11） ============
  {
    id: "koza-q3-6",
    category: CAT_YOMU,
    title: "問3（入力 6）",
    description: "配列から数を探す（外部入力=6）",
    arrayBase: 1,
    note: "【外部からの入力】= 6 を suji に固定代入しています。",
    leadText:
      "問3：次のプログラムを実行したとき画面に出力される表示として最も適当なものを選べ。配列の添字は1から始まる。\n【外部からの入力】に 6 を入力したとき、何が表示されるか。\n選択肢 ①見つかりません ②1番目に見つかりました ③2番目 ④3番目 ⑤4番目",
    source: `Num = [8, 3, 6, 4]
yousosu = 4
suji = 6
ban = 0
n を 1 から yousosu まで 1 ずつ増やしながら繰り返す:
  もし suji == Num[n] ならば:
    ban = n
もし ban == 0 ならば:
  表示する("見つかりません")
そうでなければ:
  表示する(ban, "番目に見つかりました")`,
    answer: "④ 3番目に見つかりました（Num[3]=6）",
  },
  {
    id: "koza-q3-5",
    category: CAT_YOMU,
    title: "問3（入力 5）",
    description: "見つからない場合（外部入力=5）",
    arrayBase: 1,
    note: "【外部からの入力】= 5 を suji に固定代入しています。",
    leadText:
      "問3（続き）：【外部からの入力】に 5 を入力したとき、何が表示されるか。配列の添字は1から始まる。",
    source: `Num = [8, 3, 6, 4]
yousosu = 4
suji = 5
ban = 0
n を 1 から yousosu まで 1 ずつ増やしながら繰り返す:
  もし suji == Num[n] ならば:
    ban = n
もし ban == 0 ならば:
  表示する("見つかりません")
そうでなければ:
  表示する(ban, "番目に見つかりました")`,
    answer: "① 見つかりません（5 は配列にない）",
  },

  // ============ 問4 while 版の探索・実行回数（p12） ============
  {
    id: "koza-q4-6",
    category: CAT_YOMU,
    title: "問4（入力 6）",
    description: "(09) n=n+1 は何回実行される？",
    arrayBase: 1,
    note: "【外部からの入力】= 6 を suji に固定代入。「n=n+1」の実行回数を数えよう。",
    leadText:
      "問4：次のプログラムを実行したとき (09) 行目「n = n + 1」の処理は何回実行されるか。配列の添字は1から始まる。\n【外部からの入力】に 6 を入力したとき。見つかった時点でループが止まる（ban が 0 でなくなる）ことに注目。",
    source: `Num = [8, 3, 6, 4, 5, 2]
yousosu = 6
suji = 6
ban = 0
n = 1
n <= yousosu かつ ban == 0 の間繰り返す:
  もし suji == Num[n] ならば:
    ban = n
  n = n + 1
もし ban == 0 ならば:
  表示する("見つかりません")
そうでなければ:
  表示する(ban, "番目に見つかりました")`,
    answer: "3回（n=1,2,3 で 6 を発見。各回の末尾で n=n+1 が実行される）",
  },
  {
    id: "koza-q4-1",
    category: CAT_YOMU,
    title: "問4（入力 1）",
    description: "見つからない場合の実行回数",
    arrayBase: 1,
    note: "【外部からの入力】= 1 を suji に固定代入。",
    leadText:
      "問4（続き）：【外部からの入力】に 1 を入力したとき、(09)「n = n + 1」は何回実行されるか。配列の添字は1から始まる。",
    source: `Num = [8, 3, 6, 4, 5, 2]
yousosu = 6
suji = 1
ban = 0
n = 1
n <= yousosu かつ ban == 0 の間繰り返す:
  もし suji == Num[n] ならば:
    ban = n
  n = n + 1
もし ban == 0 ならば:
  表示する("見つかりません")
そうでなければ:
  表示する(ban, "番目に見つかりました")`,
    answer: "6回（最後まで見つからず、n が 1→7 まで 6 回増える）",
  },

  // ============ 問5 穴埋め（合計・平均・p13） ============
  {
    id: "koza-q5",
    category: CAT_ANAUME,
    title: "問5（合計点と平均点）",
    description: "ループで合計を求め、平均を計算する",
    arrayBase: 1,
    leadText:
      "問5：ある生徒の得点が国語80・数学75・英語85だった。得点を配列に設定し、合計点と平均点を表示するプログラムの空欄を埋めよ。配列の添字は1から始まる。\n左の各空欄で選択肢を選ぶと、コードの【1】【2】に挿入されます。すべて埋めてから実行して確かめよう。",
    source: `Tokuten = [80, 75, 85]
kamokusu = 3
goukeiten = 0
kamoku を 1 から kamokusu まで 1 ずつ増やしながら繰り返す:
  goukeiten = 【1】
heikinten = 【2】
表示する("合計点：", goukeiten)
表示する("平均点：", heikinten)`,
    blanks: [
      {
        label: "空欄1（(05)行 goukeiten =）",
        options: [
          "Tokuten[kamoku]",
          "goukeiten + Tokuten[kamoku]",
          "Tokuten[kamokusu]",
          "goukeiten + Tokuten[kamokusu]",
        ],
        answer: 1,
      },
      {
        label: "空欄2（(06)行 heikinten =）",
        options: [
          "Tokuten[kamokusu]",
          "Tokuten[kamokusu] / kamokusu",
          "goukeiten × kamokusu",
          "goukeiten / kamokusu",
        ],
        answer: 3,
      },
    ],
    answer: "空欄1=②, 空欄2=④ → 合計点：240 / 平均点：80",
  },

  // ============ 問6 穴埋め（最高点探索・p14） ============
  {
    id: "koza-q6",
    category: CAT_ANAUME,
    title: "問6（最高点の科目）",
    description: "最も高い得点の科目を探す",
    arrayBase: 1,
    leadText:
      "問6：得点が国語80・数学75・英語85・理科65・社会70。最高点の科目名と得点を表示するプログラムの空欄を埋めよ。saikou には最高点の科目番号を入れていく。配列の添字は1から始まる。",
    source: `Tokuten = [80, 75, 85, 65, 70]
Kamokumei = ["国語", "数学", "英語", "理科", "社会"]
kamokusu = 5
saikou = 1
kamoku を 2 から kamokusu まで 1 ずつ増やしながら繰り返す:
  もし 【1】 ならば:
    【2】
表示する("最高点：", Kamokumei[saikou], Tokuten[saikou])`,
    blanks: [
      {
        label: "空欄1（(06)行 もし …）",
        options: [
          "kamoku > saikou",
          "kamoku < saikou",
          "Tokuten[kamoku] > Tokuten[saikou]",
          "Tokuten[kamoku] < Tokuten[saikou]",
        ],
        answer: 2,
      },
      {
        label: "空欄2（(07)行 … を実行）",
        options: [
          "kamoku = saikou",
          "saikou = kamoku",
          "kamoku = Tokuten[saikou]",
          "saikou = Tokuten[kamoku]",
        ],
        answer: 1,
      },
    ],
    answer: "空欄1=③, 空欄2=② → 最高点：英語 85",
  },

  // ============ 問7 穴埋め（買い物かご合計・共テレベル・p15） ============
  {
    id: "koza-q7a",
    category: CAT_ANAUME,
    title: "問7-前半（合計金額）",
    description: "かごの商品の合計金額を求める",
    arrayBase: 1,
    leadText:
      "問7：ショッピングサイトで、かごに入れた商品の合計金額を計算する。商品 a の価格は Kakaku[a]。かごに入れた商品番号を順に Kago に格納し、点数を tensu に格納する。空欄を埋めよ。配列の添字は1から始まる。\n例）商品3,6,4,1 の順にかごへ → Kago = [3, 6, 4, 1]",
    source: `Kakaku = [400, 240, 520, 310, 250, 300]
syurui = 6
Kago = [3, 6, 4, 1]
tensu = 4
goukei = 【1】
n を 1 から 【2】 まで 1 ずつ増やしながら繰り返す:
  syouhin = 【3】
  goukei = goukei + Kakaku[syouhin]
表示する("合計金額：", goukei)`,
    blanks: [
      {
        label: "空欄1（(05)行 goukei =）",
        options: ["1", "2", "3", "0"],
        answer: 3,
      },
      {
        label: "空欄2（(06)行 1 から … まで）",
        options: ["syurui", "tensu", "Kago[syurui]", "Kago[tensu]"],
        answer: 1,
      },
      {
        label: "空欄3（(07)行 syouhin =）",
        options: ["n", "Kago[n]", "Kakaku[n]", "Kago[n] + Kakaku[n]"],
        answer: 1,
      },
    ],
    answer:
      "空欄1=④(0), 空欄2=②(tensu), 空欄3=②(Kago[n]) → 合計金額：1530（520+300+310+400）",
  },
  {
    id: "koza-q7b",
    category: CAT_ANAUME,
    title: "問7-後半（クーポンで半額）",
    description: "クーポンに対応する商品を半額にする",
    arrayBase: 1,
    note: "半額は nebiki=0.5 を価格に掛けて算出（小数を扱います）。",
    leadText:
      "問7-後半：クーポンを持っていると対応する商品が半額になる。半額は nebiki に 0.5 を入れ、価格に掛けて求める。商品 a に対応するクーポン番号は a。持っているクーポン番号を Waribiki に、その数を kazu に格納する。ここでは番号2,3,6 のクーポンを持っている。空欄を埋めよ。配列の添字は1から始まる。",
    source: `Kakaku = [400, 240, 520, 310, 250, 300]
syurui = 6
Kago = [3, 6, 4, 1]
tensu = 4
Waribiki = [2, 3, 6]
kazu = 3
goukei = 0
n を 1 から 【1】 まで 1 ずつ増やしながら繰り返す:
  nebiki = 1
  m を 1 から 【3】 まで 1 ずつ増やしながら繰り返す:
    もし 【4】 ならば:
      nebiki = 0.5
      表示する("商品", Kago[n], "が半額となります")
  syouhin = 【2】
  goukei = goukei + Kakaku[syouhin] × nebiki
表示する("合計金額：", goukei)`,
    blanks: [
      {
        label: "空欄2（(08)行 1 から … まで）",
        options: ["syurui", "tensu", "Kago[syurui]", "Kago[tensu]"],
        answer: 1,
      },
      {
        label: "空欄3（(14)行 syouhin =）",
        options: ["n", "Kago[n]", "Kakaku[n]", "Kago[n] + Kakaku[n]"],
        answer: 1,
      },
      {
        label: "空欄4（(10)行 1 から … まで）",
        options: ["syurui", "tensu", "kazu", "n"],
        answer: 2,
      },
      {
        label: "空欄5（(11)行 もし …）",
        options: [
          "m == n",
          "Waribiki[m] == n",
          "m == Kago[n]",
          "Waribiki[m] == Kago[n]",
        ],
        answer: 3,
      },
    ],
    answer:
      "空欄2=②(tensu), 空欄3=②(Kago[n]), 空欄4=③(kazu), 空欄5=④(Waribiki[m]==Kago[n]) → 商品3・商品6が半額 / 合計金額：1120",
  },
];

/** @type {import("../src/samples").ProblemSet} */
const course = {
  format: "coding-sim-problemset",
  version: 1,
  title: "共通テスト情報 特別講座（プログラミング）",
  problems,
};

const json = JSON.stringify(course, null, 2) + "\n";
writeFileSync(resolve(root, "src/samples/course.json"), json);
mkdirSync(resolve(root, "presets"), { recursive: true });
writeFileSync(resolve(root, "presets/情報I-特別講座.json"), json);
console.log(`wrote ${problems.length} problems`);
