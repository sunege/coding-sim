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
    answer: `【答え】8

【順番に追う】
① hensu = 5 → 箱 hensu の中身は 5
② hensu = hensu + 3 → まず右辺を計算（今の hensu は 5 なので 5 + 3 = 8）。その 8 を同じ hensu に入れ直す
③ 表示する(hensu) → 8

【つまづきポイント】
「=」は数学の「等しい」ではなく代入（右の値を左の箱に入れる）。
だから hensu = hensu + 3 は矛盾ではなく「hensu を 3 だけ増やす」という意味。
右辺を先に計算してから左の箱へ入れる、の順番を意識しよう。`,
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
    answer: `【答え】[3, 1, 8]

【順番に追う】（添字は1から）
最初 List = [2, 5, 8]（List[1]=2, List[2]=5, List[3]=8）
① List[2] = 1 → 2番目だけ 1 に。List = [2, 1, 8]
② List[1] = List[1] + List[2] → 右辺は「今の値」で 2 + 1 = 3。1番目に入れる。List = [3, 1, 8]

【つまづきポイント】
①で List[2] を 5 から 1 に書きかえた「後」に②を計算する。
だから②の List[2] は 5 ではなく 1。書きかえ後の新しい値を使う点に注意。`,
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
    answer: `【答え】上から順に 3.5 / 3 / 1 / 偽 / 真 / 真 / 偽 / 真

【1つずつ確認】a = 7, b = 2
・a / b = 7 / 2 = 3.5   （/ は実数の割り算。小数が出る）
・a ÷ b = 7 ÷ 2 = 3     （÷ は商。あまりは切り捨て）
・a % b = 7 % 2 = 1     （% はあまり）
・a == b → 7 は 2 と等しい？ → 偽
・a != b → 等しくない？ → 真
・a > b  → 7 > 2 → 真
・a <= b → 7 は 2 以下？ → 偽
・not(a == b) → 「等しい(偽)」の反対 → 真

【つまづきポイント】
共通テストでは ÷ と / は別物。÷ ＝ 商（整数、あまり切り捨て）、/ ＝ 実数の割り算。
7 ÷ 2 = 3 と 7 / 2 = 3.5 のように答えが変わる。どちらの割り算かを見分けよう。`,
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
    answer: `【答え】10より大きい

【順番に判定】a = 15
① もし a > 20 → 15 > 20 → 偽（この枝は実行しない）
② そうでなくもし a > 10 → 15 > 10 → 真！ → b = "10より大きい" を実行
③ ②を実行したので、残りの そうでなければ は見ない

【つまづきポイント】
条件は上から順に見て、最初に真になった1つの枝だけを実行して分岐を終える。
a > 10 は「10より大きい全部」だが、a > 20 の“後”にあるので、
20より大きい数は先に①で捕まる。順番が結果を決める。`,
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
    answer: `【答え】1 2 3（縦に表示される）

【1周ずつ追う】
a=1 → 条件 1<4 は真 → 表示(1) → a=2
a=2 → 条件 2<4 は真 → 表示(2) → a=3
a=3 → 条件 3<4 は真 → 表示(3) → a=4
a=4 → 条件 4<4 は偽 → ループ終了

【つまづきポイント】
まず「表示してから」a を増やすので、表示されるのは 1〜3。
a=4 になった時点で条件が偽になるため、4 は表示されない。
「4未満（< 4）」なので 4 は含まれない、と読むのがコツ。`,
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
    answer: `【答え】鈴木 小林

【i の動き】1 から 3(ninzu) まで「2 ずつ」増やす
i=1 → Name[1] = "鈴木" を表示
i=3 → Name[3] = "小林" を表示（次は i=5 で 3 を超えるので終了）

【つまづきポイント】
「2 ずつ」なので i は 1 → 3 と飛ぶ。i=2（佐藤）は実行されない。
増やす幅（差分）が 1 でないループは、飛ばされる番号が出ることに注意。`,
  },

  // ============ 問1 コードを読む練習①（p9） ============
  ...(() => {
    const lead =
      "問1：「計算結果 : 3」と表示されるコードをすべて選べ。配列の添字は1から始まるものとする。\n①〜⑤を1つずつ実行して、出力が 3 になるものを確かめよう。";
    const mk = (n, src, out, ok, why) => ({
      id: `koza-q1-${n}`,
      category: CAT_YOMU,
      title: `問1-${"①②③④⑤"[n - 1]}`,
      description: `計算結果は 3 になる？（${ok ? "○" : "×"}）`,
      arrayBase: 1,
      leadText: lead,
      source: src,
      answer: `【この選択肢】${"①②③④⑤"[n - 1]}
出力は「計算結果：${out}」→ ${ok ? "◯ 3 になる（正解の一つ）" : "✗ 3 にならない"}

${why}

【問全体の正解】3 になるのは ① と ④ の2つ。`,
    });
    return [
      mk(
        1,
        `a = 2\nb = 1\nb = a + b\n表示する("計算結果：", b)`,
        3,
        true,
        `【追う】b = a + b = 2 + 1 = 3 を b に入れる。素直に足すだけ。`,
      ),
      mk(
        2,
        `a = 2\nb = 3\nb = a\na = b\n表示する("計算結果：", a)`,
        2,
        false,
        `【追う】b = a で b が 2 に上書き。次に a = b だが b はもう 2 なので a = 2。表示は a = 2。
【つまづき】2 行で入れ替えたつもりでも、退避用の一時変数(tmp)が無いと、
先に上書きされた値で計算してしまい交換にならない。`,
      ),
      mk(
        3,
        `Num = [5, 3, 6, 2]\na = Num[3]\n表示する("計算結果：", a)`,
        6,
        false,
        `【追う】添字は1から。Num[3] は先頭から3番目＝6。よって a = 6。
【つまづき】0始まりだと勘違いすると3番目を取り違える。この問題は1始まり。`,
      ),
      mk(
        4,
        `Num = [5, 3, 6, 2]\nNum[1] = Num[1] - Num[4]\n表示する("計算結果：", Num[1])`,
        3,
        true,
        `【追う】Num[1]=5, Num[4]=2。5 - 2 = 3 を Num[1] に入れ直す。表示は 3。`,
      ),
      mk(
        5,
        `Num = [5, 3, 6, 2]\na = Num[4] + 1\n表示する("計算結果：", Num[a])`,
        6,
        false,
        `【追う】a = Num[4] + 1 = 2 + 1 = 3。表示するのは Num[a] = Num[3] = 6。
【つまづき】Num[a] は「a 番目」。計算で出た a(=3) を“添字”として使う二段構え。
a の値そのもの(3)ではなく、その位置の要素(6)が表示される。`,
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
    answer: `【答え】8 / 3 / 8 / 2

【順番に追う】最初 List = [8, 3, 6, 2]
① List[3] = List[1] → List[3] に 8 を入れる。List = [8, 3, 8, 2]
② List[1] = List[3] → List[3] はもう 8 なので List[1] = 8（変化なし）。List = [8, 3, 8, 2]
表示は List[1〜4] の順で 8 / 3 / 8 / 2

【つまづきポイント】
一時変数(tmp)が無いので「交換」にはならない。
①で List[3] が 8 に上書きされ、元の 6 が消えてしまう。
そのため②では消えた 6 を List[1] に戻せず、両方 8 になる。次の B と見比べよう。`,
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
    answer: `【答え】6 / 3 / 8 / 2

【順番に追う】最初 List = [8, 3, 6, 2]
① tmp = List[3] → tmp に 6 を退避（逃がす）
② List[3] = List[1] → List[3] = 8。List = [8, 3, 8, 2]
③ List[1] = tmp → List[1] = 6。List = [6, 3, 8, 2]
表示は 6 / 3 / 8 / 2

【ポイント】
tmp に先に 6 を逃がしておくので、List[3] を 8 で上書きしても 6 が生き残る。
だから List[1] と List[3] を正しく交換できる。
A との違いは「tmp があるかどうか」。交換には必ず一時変数が要る。`,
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
    answer: `【答え】④ 3番目に見つかりました

【順番に追う】Num = [8, 3, 6, 4]、探す数 suji = 6、最初 ban = 0
n=1: 6 == Num[1](8)? 偽
n=2: 6 == Num[2](3)? 偽
n=3: 6 == Num[3](6)? 真！ → ban = 3
n=4: 6 == Num[4](4)? 偽
ループ後 ban = 3（≠0）なので「3番目に見つかりました」

【つまづきポイント】
このループは見つかっても最後まで回る（途中で止まらない）。
ban は「一致した位置の番号」を覚える箱。ban が 0 のままなら「未発見」の合図。
今回一致は1か所だけなので ban = 3。`,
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
    answer: `【答え】① 見つかりません

【順番に追う】Num = [8, 3, 6, 4] に 5 は無い
n=1〜4 まで、5 == Num[n] はすべて偽 → ban は 0 のまま
ループ後 ban == 0 なので「見つかりません」

【ポイント】
最初に ban = 0 と置いて「まだ見つかっていない」印にしている。
一度も一致しなければ 0 のまま＝未発見、と判定できる仕組み。
探索プログラムでは「見つからなかったとき」の初期値がとても大切。`,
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
    answer: `【答え】3回

【順番に追う】Num = [8, 3, 6, 4, 5, 2]、suji = 6
条件は「n ≦ 6 かつ ban == 0（まだ未発見）」
1周目 n=1: Num[1]=8 ≠ 6 → 末尾で n=n+1（1回目）→ n=2
2周目 n=2: Num[2]=3 ≠ 6 → n=n+1（2回目）→ n=3
3周目 n=3: Num[3]=6 一致！ban=3 → n=n+1（3回目）→ n=4
4周目の前: ban が 3（≠0）になり条件が偽 → もうループに入らない
→ n=n+1 が実行されたのは 3 回

【つまづきポイント】
一致した回も、その周の最後で n=n+1 が実行される（だから2回ではなく3回）。
条件に「かつ ban==0」があるので、見つけた次の判定でループが止まる。
問3（最後まで回る版）と違い、無駄に最後まで回らないのがこの while 版の特徴。`,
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
    answer: `【答え】6回

【順番に追う】Num = [8, 3, 6, 4, 5, 2] に 1 は無い。ban は最後まで 0 のまま
毎周 Num[n] ≠ 1 なので、末尾の n=n+1 が毎回動く
n: 1→2→3→4→5→6→7 と進む（各周で1回ずつ、計6回）
n=7 になると条件 n ≦ 6 が偽になりループ終了

【ポイント】
見つからない場合は全要素を調べ切るので、実行回数＝要素数(6)。
最後に n が 7 まで進むのは、6周目の末尾でも n=n+1 が実行されるから。
「入力6のとき3回」と「入力1のとき6回」を比べると、
探す数が配列のどこにあるか（無いか）で回数が変わるのが分かる。`,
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
    answer: `【答え】空欄1＝②(goukeiten + Tokuten[kamoku])、空欄2＝④(goukeiten / kamokusu)
→ 合計点：240 / 平均点：80

【空欄1の考え方】合計は「累積」の形
「今までの合計 goukeiten に、今の科目の点 Tokuten[kamoku] を足す」をくり返す。
・①Tokuten[kamoku] だと足さずに上書き＝最後の科目の点だけになる
・添字は kamoku（今の科目）。kamokusu(3で固定)にすると毎回3科目目を足してしまう

【空欄2の考え方】平均 ＝ 合計 ÷ 科目数
ループの外で1回だけ計算する。goukeiten / kamokusu = 240 / 3 = 80。
・③goukeiten × kamokusu は掛け算なので誤り

【追う】goukeiten: 0 →(+80)80 →(+75)155 →(+85)240。平均 240/3 = 80

【つまづきポイント】
合計用の箱 goukeiten = 0 は「ループの前」で初期化しておくこと（これが土台）。
Tokuten[kamokusu] は常に3番目(85)を指すので、ループ変数 kamoku と混同しない。`,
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
    answer: `【答え】空欄1＝③(Tokuten[kamoku] > Tokuten[saikou])、空欄2＝②(saikou = kamoku)
→ 最高点：英語 85

【何をしているか】
saikou は「今までで一番点が高い科目の番号」。最初は 1（国語）を仮の最高とする。
kamoku を 2〜5 と回し、今の科目が今の最高より高ければ、最高を更新していく。

【空欄1】比べるのは「番号」ではなく「点数」
Tokuten[kamoku] > Tokuten[saikou]（今の科目の点 ＞ 最高科目の点）。
・①kamoku > saikou は番号どうしの比較で意味が違う

【空欄2】更新するのは「番号」
saikou = kamoku（最高の“番号”を今の科目の番号に更新）。
・①kamoku = saikou は代入の向きが逆でループ変数を壊す
・④saikou = Tokuten[kamoku] は番号の箱に点数を入れてしまい誤り

【追う】Tokuten=[80,75,85,65,70]、saikou の変化
1 →(75>80✗)→(85>80◯ saikou=3)→(65>85✗)→(70>85✗)→ saikou=3
Kamokumei[3]=英語, Tokuten[3]=85

【つまづきポイント】
「点数で比べて、番号を覚える」の役割分担がカギ。
点数と番号を取り違えると、判定も更新も全部ずれてしまう。`,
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
    answer: `【答え】空欄1＝④(0)、空欄2＝②(tensu)、空欄3＝②(Kago[n])
→ 合計金額：1530

【空欄1】合計をためる箱は 0 で初期化
goukei = 0。①〜③のような数から始めると、その分だけ多く足されてしまう。

【空欄2】回す回数は「かごの点数」＝ tensu(4)
Kago には商品番号が tensu 個入っている。
syurui(6) は商品の“種類数”なので回数には使えない。

【空欄3】n 番目にかごへ入れた“商品番号”を取り出す
syouhin = Kago[n]。これを使って値段 Kakaku[syouhin] を引く。
・①n だと「かごの順番」をそのまま商品番号にしてしまう（別物）

【追う】Kago=[3,6,4,1]、Kakaku=[400,240,520,310,250,300]
n=1: 商品3 → Kakaku[3]=520
n=2: 商品6 → Kakaku[6]=300
n=3: 商品4 → Kakaku[4]=310
n=4: 商品1 → Kakaku[1]=400
合計 520+300+310+400 = 1530

【つまづきポイント】
「かごの順番 n」→「商品番号 Kago[n]」→「値段 Kakaku[商品番号]」の3段階をたどる。
どこか1つ飛ばすとズレる。まず Kago[n] で番号に直してから値段を引くのがコツ。`,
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
    answer: `【答え】(08)行＝②(tensu)、(14)行＝②(Kago[n])、(10)行＝③(kazu)、(11)行＝④(Waribiki[m]==Kago[n])
→ 商品3・商品6が半額 / 合計金額：1120

【全体のしくみ】二重ループ
外ループ n：かごの商品を1つずつ見る（前半と同じ）。
内ループ m：持っているクーポン Waribiki を全部調べ、今の商品に使えるか探す。
使えたら nebiki を 1（定価）から 0.5（半額）に変える。

【(08)行】外ループはかごの点数 tensu(4) 回。
【(14)行】値段を引く商品番号は syouhin = Kago[n]（前半と同じ）。
【(10)行】内ループはクーポンの枚数 kazu(3) 回。syurui や tensu ではない。
【(11)行】クーポン番号 Waribiki[m] が、今の商品番号 Kago[n] と一致するか。
   商品 a のクーポン番号は a なので、「クーポン番号 ＝ 商品番号」で判定する。
   ・②Waribiki[m] == n は「かごの順番 n」と比べてしまい誤り

【追う】Waribiki=[2,3,6]、Kago=[3,6,4,1]
n=1: 商品3 → クーポン有 → 520×0.5=260（半額表示）
n=2: 商品6 → クーポン有 → 300×0.5=150（半額表示）
n=3: 商品4 → 無 → 310
n=4: 商品1 → 無 → 400
合計 260+150+310+400 = 1120

【つまづきポイント】
・nebiki = 1 は「商品ごとに」内ループの前で毎回リセットする
  （ある商品の半額判定が、次の商品に残らないようにするため）。
・比べるのは Waribiki[m] と Kago[n]（どちらも“商品番号”）。
  n（かごの順番）と混同しないこと。前半の考え方の発展版。`,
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
