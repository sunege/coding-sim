// 共通テスト「情報I」第3問（プログラミング）を模した「模擬問題」を生成するスクリプト。
//   node scripts/gen-mocks.mjs
// 出力: src/samples/mock1.json … mock10.json（アプリ内蔵用）
//       presets/情報I-模擬問題N.json（配布用・同一内容）
//
// このファイルが模擬問題の唯一の原本。設計方針（要件.md／CLAUDE.md／実際の出題傾向に準拠）:
//   ・1カタログ＝本番の第3問1つ相当の大問。問1（手計算をマークで答える）＋問2（基本穴埋め）
//     ＋問3（発展穴埋め）で構成。本番同様、1つの課題を段階的に解決する流れにする。
//   ・本番の傾向（試作問題=釣り銭込み硬貨最小化／2025本試験=合宿の担当割当／2026本試験=待ち時間）
//     に合わせ、「身近な課題のシミュレーション・集計・最適化」を軸に題材を配分する。
//   ・空欄はプログラム1本あたり3〜4個（本番は4〜6個）。正解選択肢の位置は問題ごとにばらす。
//   ・誤りの選択肢は「選んで実行しても正解と同じ出力になってしまう」ものを置かない
//     （データに同数タイを入れる等で > と >= の違いが出るようにしてある。変更時は要検算）。
//   ・配列の添字は本番同様すべて 1 始まり（arrayBase:1）。変数名はローマ字（ASCII識別子のみ）。
//   ・穴埋めは source の空欄を全角マーカー【1】【2】…で表し、選択肢と正解番号(0始まり)を blanks に格納。
//     【k】は blanks[k-1] に対応。全部正解で埋めると answerSource() が実行可能になる（テストが検証）。

import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

// ============================================================
// 模擬問題1：学級委員選挙の集計（度数集計＋最多値探索・同数処理・易〜標準）
// ============================================================
const CAT1 = "第3問 学級委員選挙の集計";
const mock1 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題1（集計・最多値）",
  problems: [
    {
      id: "mock1-q1",
      category: CAT1,
      title: "問1 データを読み取る",
      description: "投票結果から候補2の得票を手で数えてマークする",
      arrayBase: 1,
      leadText:
        "あるクラスで学級委員を1人選ぶ投票を行った。候補は4人（番号1〜4）で、10人が1票ずつ投じた。投票結果は配列 Vote に、投じられた候補番号が到着順に並んでいる。配列の添字は1から始まる。\n\n問1：プログラムにする前に、候補2が何票を得たか、Vote を目で数えて空欄【1】にマークしよう。実行すると Vote の中身とあなたの答えを確認できる。",
      source: `Vote = [2, 4, 1, 2, 4, 3, 2, 4, 2, 4]
表示する(Vote)
表示する("候補2の得票（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（候補2の得票数）",
          options: ["3", "4", "5", "2"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②4。Vote の中の「2」は 1・4・7・9 番目の4個。実は候補4も4票で並んでいる（同数の処理は問3の要になる）。この『番号ごとに個数を数える』処理を問2でプログラムにする。",
    },
    {
      id: "mock1-q2",
      category: CAT1,
      title: "問2 得票を集計する（穴埋め）",
      description: "配列 Count に候補ごとの得票数を数え上げる",
      arrayBase: 1,
      leadText:
        "問2：各候補の得票数を数える。候補は4人なので、集計用の配列 Count（添字1〜4、初期値はすべて0）を用意し、Vote を先頭から1票ずつ見て、その票の候補の欄を1増やす。投票は全部で ninzu 票ある。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：Vote[i] は「i番目に投じられた候補の番号」。その番号を Count の添字に使う（配列の要素を別の配列の添字にする）。",
      source: `Vote = [2, 4, 1, 2, 4, 3, 2, 4, 2, 4]
ninzu = 10
Count = [0, 0, 0, 0]
i を 1 から 【1】 まで 1 ずつ増やしながら繰り返す:
  bangou = 【2】
  Count[bangou] = 【3】
表示する(Count)`,
      blanks: [
        {
          label: "空欄1（繰り返しの終わり）",
          options: ["4", "ninzu", "ninzu - 1", "Count[i]"],
          answer: 1,
        },
        {
          label: "空欄2（bangou =）",
          options: ["Vote[i]", "i", "Count[i]", "Vote[bangou]"],
          answer: 0,
        },
        {
          label: "空欄3（Count[bangou] =）",
          options: [
            "bangou + 1",
            "Count[i] + 1",
            "Count[bangou] + 1",
            "Count[bangou] + Vote[i]",
          ],
          answer: 2,
        },
      ],
      answer:
        "空欄1=②ninzu, 空欄2=①Vote[i], 空欄3=③Count[bangou] + 1 → Count は [1, 4, 1, 4]（候補1:1票, 候補2:4票, 候補3:1票, 候補4:4票）。票は ninzu＝10件すべて見る。空欄1を 4 にすると最初の4票しか数えない。",
    },
    {
      id: "mock1-q3",
      category: CAT1,
      title: "問3 最多得票の候補を求める（穴埋め）",
      description: "同数なら番号の小さい方を当選とする",
      arrayBase: 1,
      leadText:
        "問3：問2で得た得票数の配列 Count から、最も得票の多い候補（当選者）の番号 tousen を求めて表示する。最初に候補1を仮の当選と置き、2番目以降の候補と比べて『より多ければ』当選を更新する。今回のデータでは候補2と候補4が同数（4票）で並んでいるが、規則により同数のときは番号の小さい方を当選とする。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：同数で更新しないためには、比較を『より大きい（>）』にする。",
      source: `Count = [1, 4, 1, 4]
kouho = 4
tousen = 【1】
i を 2 から kouho まで 1 ずつ増やしながら繰り返す:
  もし 【2】 ならば:
    tousen = 【3】
表示する("当選は候補", tousen)
表示する("得票数", Count[tousen])`,
      blanks: [
        {
          label: "空欄1（tousen の最初の値）",
          options: ["0", "1", "kouho", "i"],
          answer: 1,
        },
        {
          label: "空欄2（もし …）",
          options: [
            "Count[i] > Count[tousen]",
            "Count[i] >= Count[tousen]",
            "Count[i] < Count[tousen]",
            "i > tousen",
          ],
          answer: 0,
        },
        {
          label: "空欄3（tousen =）",
          options: ["Count[i]", "i", "tousen", "i + 1"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②1, 空欄2=①Count[i] > Count[tousen], 空欄3=②i → 当選は候補2・得票数4。候補2と候補4は同数4票だが、比較が >（より大きい）なので先に見つかった番号の小さい候補2が残る。>= にすると候補4に更新されてしまい規則に反する。",
    },
  ],
};

// ============================================================
// 模擬問題2：レジの待ち時間（累積＋最も早く空くレジへの割当・標準）
// 2025本試験（担当割当）・2026本試験（待ち時間）と同系統の題材。
// ============================================================
const CAT2 = "第3問 レジの待ち時間";
const mock2 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題2（待ち時間・割当）",
  problems: [
    {
      id: "mock2-q1",
      category: CAT2,
      title: "問1 待ち時間を考える",
      description: "3番目の客の待ち時間を手で求めてマークする",
      arrayBase: 1,
      leadText:
        "文化祭の模擬店にレジが1台ある。客は到着順に1列に並び、前の客の会計がすべて終わってから自分の会計が始まる。i番目の客の会計にかかる時間（分）は配列 Time に入っている。配列の添字は1から始まる。\n\n問1：3番目の客は、並び始めてから自分の会計が始まるまで何分待つか。手で求めて空欄【1】にマークしよう。",
      source: `Time = [4, 2, 5, 3, 6]
表示する(Time)
表示する("3番目の客の待ち時間（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（3番目の客の待ち時間）",
          options: ["4", "6", "11", "2"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②6分。3番目の客は1番目(4分)と2番目(2分)の会計が終わるのを待つので 4+2=6分。『自分より前の客の会計時間の合計＝待ち時間』という規則を、問2でプログラムにする。",
    },
    {
      id: "mock2-q2",
      category: CAT2,
      title: "問2 各客の待ち時間（穴埋め）",
      description: "経過時間を累積して待ち時間を配列に記録",
      arrayBase: 1,
      leadText:
        "問2：客1人ずつの待ち時間を配列 Wait に記録する。変数 keika に『レジがそれまでに使った合計時間』をため、i番目の客の待ち時間はその時点の keika に等しい。記録したら keika にその客の会計時間を足して次の客に進む。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：最初の客は待たない（待ち時間0）。keika の最初の値をどうすべきか考えよう。",
      source: `Time = [4, 2, 5, 3, 6]
kyaku = 5
Wait = [0, 0, 0, 0, 0]
keika = 【1】
i を 1 から kyaku まで 1 ずつ増やしながら繰り返す:
  Wait[i] = 【2】
  keika = 【3】
表示する(Wait)`,
      blanks: [
        {
          label: "空欄1（keika の最初の値）",
          options: ["0", "1", "Time[1]", "kyaku"],
          answer: 0,
        },
        {
          label: "空欄2（Wait[i] =）",
          options: ["Time[i]", "keika", "keika + Time[i]", "Wait[i] + Time[i]"],
          answer: 1,
        },
        {
          label: "空欄3（keika =）",
          options: ["keika + Time[i]", "keika + Wait[i]", "Time[i]", "keika + 1"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①0, 空欄2=②keika, 空欄3=①keika + Time[i] → Wait は [0, 4, 6, 11, 14]。最初の客は待ち時間0で、最後の客は14分待つ。『記録してから足す』順番が要。",
    },
    {
      id: "mock2-q3",
      category: CAT2,
      title: "問3 レジ3台に振り分ける（穴埋め）",
      description: "最も早く空くレジに客を割り当て最大待ち時間を求める",
      arrayBase: 1,
      leadText:
        "問3：混雑を減らすためレジを3台に増やし、客も7人に増えた。各レジが次に空く時刻を配列 Free（3台ぶん、初期値0）で管理する。客は到着順に、そのとき『最も早く空くレジ』に並ぶ。その客の待ち時間はそのレジが空く時刻に等しく、並んだレジの空く時刻はその客の会計時間ぶんだけ遅くなる。全員のうち最大の待ち時間 saidai を求めて表示する。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：内側の繰り返し（r を 2 から daisu まで）で、Free が最も小さい（いちばん早く空く）レジの番号を hayai に探している。『最も早く空く係に仕事を割り当てる』考え方は2025年本試験第3問（合宿の担当割当）と同じ。",
      source: `Time = [4, 2, 5, 3, 6, 1, 4]
kyaku = 7
daisu = 3
Free = [0, 0, 0]
saidai = 0
i を 1 から kyaku まで 1 ずつ増やしながら繰り返す:
  hayai = 1
  r を 2 から daisu まで 1 ずつ増やしながら繰り返す:
    もし 【1】 ならば:
      hayai = r
  matite = 【2】
  もし matite > saidai ならば:
    saidai = matite
  Free[hayai] = 【3】
表示する("最大待ち時間", saidai)`,
      blanks: [
        {
          label: "空欄1（もし … ならば hayai=r）",
          options: [
            "Free[r] > Free[hayai]",
            "Free[r] < Free[hayai]",
            "Free[r] < Free[i]",
            "r < hayai",
          ],
          answer: 1,
        },
        {
          label: "空欄2（matite =）",
          options: ["Free[hayai]", "Time[i]", "saidai", "Free[i]"],
          answer: 0,
        },
        {
          label: "空欄3（Free[hayai] =）",
          options: ["Free[hayai] + Time[i]", "matite", "Time[i]", "Free[hayai] + 1"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=②Free[r] < Free[hayai], 空欄2=①Free[hayai], 空欄3=①Free[hayai] + Time[i] → 最大待ち時間は5分。客を3台に分散するので、1台のとき（問2の最大14分）より大きく減る。内側の繰り返しは『配列の最小値（最も早く空くレジ）を探す』処理そのもの。",
    },
  ],
};

// ============================================================
// 模擬問題3：総当たり戦の勝敗表（2次元配列の走査＋同率チーム数・やや難）
// ============================================================
const CAT3 = "第3問 総当たり戦の勝敗表";
const mock3 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題3（2次元配列・集計）",
  problems: [
    {
      id: "mock3-q1",
      category: CAT3,
      title: "問1 勝敗表を読み取る",
      description: "チーム1の勝ち数を手で数えてマークする",
      arrayBase: 1,
      leadText:
        "4チームで総当たり戦（各チームが他の全チームと1回ずつ、全部で6試合）を行った。結果は2次元配列 Kekka にまとめてある。Kekka[i][j] が 1 なら『チームiがチームjに勝った』、0 なら『勝っていない』を表す（自分自身 i=j は 0）。引き分けはない。配列の添字は1から始まる。\n\n問1：チーム1の勝ち数を手で数えて空欄【1】にマークしよう。1行目がチーム1の対戦結果である。",
      source: `Kekka = [[0, 1, 0, 1], [0, 0, 1, 1], [1, 0, 0, 1], [0, 0, 0, 0]]
表示する(Kekka)
表示する("チーム1の勝ち数（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（チーム1の勝ち数）",
          options: ["1", "2", "3", "0"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②2勝。1行目 [0, 1, 0, 1] の中の 1 の個数（チーム2とチーム4に勝ち）。ちなみにチーム3はチーム1に勝っている（Kekka[3][1]=1）。『各行の 1 の個数＝そのチームの勝ち数』を問2でプログラムにする。",
    },
    {
      id: "mock3-q2",
      category: CAT3,
      title: "問2 各チームの勝ち数（穴埋め）",
      description: "2次元配列を二重ループで走査して集計",
      arrayBase: 1,
      leadText:
        "問2：各チームの勝ち数を配列 Win（添字1〜4、初期値0）に集計する。外側の繰り返しでチームi、内側でその対戦相手jを順に見て、Kekka[i][j] が 1 なら Win[i] を1増やす。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：相手jもチーム1〜4の全員を順に見る（i=j のときは Kekka が 0 なので数えても影響はない）。",
      source: `Kekka = [[0, 1, 0, 1], [0, 0, 1, 1], [1, 0, 0, 1], [0, 0, 0, 0]]
team = 4
Win = [0, 0, 0, 0]
i を 1 から team まで 1 ずつ増やしながら繰り返す:
  j を 1 から 【1】 まで 1 ずつ増やしながら繰り返す:
    もし 【2】 ならば:
      Win[i] = 【3】
表示する(Win)`,
      blanks: [
        {
          label: "空欄1（内側の繰り返しの終わり）",
          options: ["i", "team", "team - 1", "j"],
          answer: 1,
        },
        {
          label: "空欄2（もし … ならば）",
          options: [
            "Kekka[i][j] == 1",
            "Kekka[j][i] == 1",
            "Kekka[i][j] == 0",
            "i == j",
          ],
          answer: 0,
        },
        {
          label: "空欄3（Win[i] =）",
          options: ["Win[j] + 1", "Win[i] + 1", "Win[i] + i", "j"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②team, 空欄2=①Kekka[i][j] == 1, 空欄3=②Win[i] + 1 → Win は [2, 2, 2, 0]。チーム1・2・3が2勝で並び、チーム4は全敗。Kekka[j][i] にすると『負け数』を数えてしまう。",
    },
    {
      id: "mock3-q3",
      category: CAT3,
      title: "問3 最多勝ちと同率チーム数（穴埋め）",
      description: "最多勝ち数と、それに並ぶチーム数を数える",
      arrayBase: 1,
      leadText:
        "問3：問2で得た勝ち数の配列 Win から、まず最多の勝ち数 saidai を求め、次にその最多勝ち数に並ぶチームが何チームあるかを narabi に数える。2チーム以上なら優勝決定戦が必要になる。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：前半は配列の最大値探索。後半は『最多勝ち数と等しい（==）』チームの個数を数える。",
      source: `Win = [2, 2, 2, 0]
team = 4
saidai = Win[1]
i を 2 から team まで 1 ずつ増やしながら繰り返す:
  もし 【1】 ならば:
    saidai = Win[i]
narabi = 0
i を 1 から team まで 1 ずつ増やしながら繰り返す:
  もし 【2】 ならば:
    narabi = 【3】
表示する("最多勝ち数", saidai)
表示する("該当チーム数", narabi)`,
      blanks: [
        {
          label: "空欄1（もし … ならば saidai を更新）",
          options: [
            "Win[i] > saidai",
            "Win[i] < saidai",
            "Win[saidai] > Win[i]",
            "i > saidai",
          ],
          answer: 0,
        },
        {
          label: "空欄2（もし … ならば narabi を増やす）",
          options: [
            "Win[i] > saidai",
            "Win[i] == saidai",
            "Win[i] < saidai",
            "Win[i] != saidai",
          ],
          answer: 1,
        },
        {
          label: "空欄3（narabi =）",
          options: ["narabi + 1", "narabi + i", "narabi + Win[i]", "saidai + 1"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①Win[i] > saidai, 空欄2=②Win[i] == saidai, 空欄3=①narabi + 1 → 最多勝ち数2・該当チーム数3。チーム1・2・3が三つどもえ（1は2に勝ち、2は3に勝ち、3は1に勝ち）で並ぶため、優勝決定戦が必要と分かる。",
    },
  ],
};

// ============================================================
// 模擬問題4：上手な硬貨の払い方（÷と%＋釣り銭込み全探索・試作問題型・標準〜やや難）
// ============================================================
const CAT4 = "第3問 上手な硬貨の払い方";
const mock4 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題4（硬貨・釣り銭の最小化）",
  problems: [
    {
      id: "mock4-q1",
      category: CAT4,
      title: "問1 硬貨の枚数を考える",
      description: "380円を最少枚数で支払う枚数を手で求めてマークする",
      arrayBase: 1,
      leadText:
        "レジでちょうどの金額を支払うとき、硬貨の枚数はできるだけ少なくしたい。使える硬貨は 500・100・50・10・5・1 円の6種類で、配列 Kouka に高い順に入っている。どの硬貨も十分な枚数を持っているとする。配列の添字は1から始まる。\n\n問1：380円をちょうど支払うときの最少の硬貨枚数を手で求め、空欄【1】にマークしよう。（高い硬貨からできるだけ多く使うとよい）",
      source: `Kouka = [500, 100, 50, 10, 5, 1]
表示する(Kouka)
表示する("380円の最少枚数（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（380円の最少枚数）",
          options: ["6", "7", "8", "5"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②7枚。100円×3＝300、50円×1＝350、10円×3＝380。合計 3+1+3=7枚。『高い硬貨から、残額で使えるだけ使う』方針を問2でプログラムにする。",
    },
    {
      id: "mock4-q2",
      category: CAT4,
      title: "問2 最少枚数を求める（穴埋め）",
      description: "商 ÷ と余り % で高額硬貨から使う",
      arrayBase: 1,
      leadText:
        "問2：金額 kingaku をちょうど支払う最少の硬貨枚数を求める。残額 nokori を高い硬貨から順に見て、その硬貨を『使えるだけ』使う。使える枚数は 残額 ÷ 硬貨（商）、残りは 残額 % 硬貨（余り）で求まる。合計枚数 maisu を表示する。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：÷ は商（整数）、% は余り。この一連の計算は、試作問題で登場した関数『枚数(金額)』の中身に当たる。問3でもこの計算を2回使う。",
      source: `Kouka = [500, 100, 50, 10, 5, 1]
shurui = 6
kingaku = 380
nokori = 【1】
maisu = 0
i を 1 から shurui まで 1 ずつ増やしながら繰り返す:
  maisu = maisu + 【2】
  nokori = 【3】
表示する("枚数", maisu)`,
      blanks: [
        {
          label: "空欄1（nokori の最初の値）",
          options: ["kingaku", "0", "Kouka[1]", "maisu"],
          answer: 0,
        },
        {
          label: "空欄2（maisu = maisu +）",
          options: [
            "nokori % Kouka[i]",
            "nokori ÷ Kouka[i]",
            "Kouka[i] ÷ nokori",
            "nokori ÷ Kouka[shurui]",
          ],
          answer: 1,
        },
        {
          label: "空欄3（nokori =）",
          options: [
            "nokori ÷ Kouka[i]",
            "nokori % Kouka[i]",
            "nokori - Kouka[i]",
            "nokori % Kouka[shurui]",
          ],
          answer: 1,
        },
      ],
      answer:
        "空欄1=①kingaku, 空欄2=②nokori ÷ Kouka[i], 空欄3=②nokori % Kouka[i] → 枚数7。100円3枚・50円1枚・10円3枚。÷（商）で枚数、%（余り）で残額を求めるのが要。",
    },
    {
      id: "mock4-q3",
      category: CAT4,
      title: "問3 釣り銭も含めて上手に払う（穴埋め）",
      description: "支払う枚数＋釣り銭の枚数の合計が最少の払い方を探す",
      arrayBase: 1,
      leadText:
        "問3：462円の買い物を考える。462円ちょうど払うと硬貨は8枚も必要だが、500円玉1枚で払うと釣り銭38円が7枚返ってきて合計8枚。では512円払うと？　このように『支払う硬貨の枚数と受け取る釣り銭の枚数の合計』が最少になる払い方を上手な払い方と呼ぶことにする（試作問題と同じ考え方）。釣り銭は 支払額 − 代金 で、店は釣り銭を最少枚数で返すとする。候補の支払額は配列 Harai に入れてあり、プログラムは前半の繰り返しで支払いの枚数を、後半の繰り返しで釣り銭の枚数を（どちらも問2と同じ計算で）maisu に合算し、合計が最少の支払額 yoi を求める。空欄【1】〜【4】を埋めよ。配列の添字は1から始まる。",
      source: `Kouka = [500, 100, 50, 10, 5, 1]
shurui = 6
kakaku = 462
Harai = [462, 465, 470, 500, 512]
kosu = 5
yoi = 0
saisyo = 99
k を 1 から kosu まで 1 ずつ増やしながら繰り返す:
  maisu = 0
  nokori = Harai[k]
  i を 1 から shurui まで 1 ずつ増やしながら繰り返す:
    maisu = maisu + nokori ÷ Kouka[i]
    nokori = nokori % Kouka[i]
  tsuri = 【1】
  nokori = 【2】
  i を 1 から shurui まで 1 ずつ増やしながら繰り返す:
    maisu = maisu + nokori ÷ Kouka[i]
    nokori = nokori % Kouka[i]
  もし 【3】 ならば:
    saisyo = maisu
    yoi = 【4】
表示する("上手な支払額", yoi)
表示する("合計枚数", saisyo)`,
      blanks: [
        {
          label: "空欄1（tsuri =）",
          options: [
            "Harai[k] - kakaku",
            "kakaku - Harai[k]",
            "Harai[k]",
            "kakaku",
          ],
          answer: 0,
        },
        {
          label: "空欄2（nokori =）",
          options: ["tsuri", "kakaku", "Harai[k]", "0"],
          answer: 0,
        },
        {
          label: "空欄3（もし … ならば）",
          options: [
            "maisu > saisyo",
            "maisu < saisyo",
            "maisu == saisyo",
            "Harai[k] < saisyo",
          ],
          answer: 1,
        },
        {
          label: "空欄4（yoi =）",
          options: ["k", "Harai[k]", "tsuri", "kakaku"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=①Harai[k] - kakaku, 空欄2=①tsuri, 空欄3=②maisu < saisyo, 空欄4=②Harai[k] → 上手な支払額512・合計枚数5。462円ちょうどは8枚、500円玉1枚は釣り銭38円が7枚で合計8枚だが、512円なら支払い4枚＋釣り銭50円玉1枚の合計5枚で済む。候補を全部試して最小を選ぶ（全探索）のが要。",
    },
  ],
};

// ============================================================
// 模擬問題5：気温データの分析（平均・条件カウント・2パス・標準）
// ============================================================
const CAT5 = "第3問 気温データの分析";
const mock5 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題5（平均・条件集計）",
  problems: [
    {
      id: "mock5-q1",
      category: CAT5,
      title: "問1 真夏日を数える",
      description: "30度以上の日数を手で数えてマークする",
      arrayBase: 1,
      leadText:
        "ある町の1週間の最高気温（℃）が配列 Temp に入っている。最高気温が30℃以上の日を『真夏日』と呼ぶ。配列の添字は1から始まる。\n\n問1：この週の真夏日は何日あるか、Temp を目で見て数え、空欄【1】にマークしよう。『30℃以上』にはちょうど30℃の日も含まれることに注意。",
      source: `Temp = [36, 25, 33, 30, 28, 29, 29]
表示する(Temp)
表示する("真夏日の日数（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（真夏日の日数）",
          options: ["2", "4", "3", "1"],
          answer: 2,
        },
      ],
      answer:
        "空欄1=③3日。30以上は 36・33・30 の3つ（ちょうど30も含む）。『30以上を数える』処理を問2でプログラムにする。",
    },
    {
      id: "mock5-q2",
      category: CAT5,
      title: "問2 平均気温と真夏日数（穴埋め）",
      description: "合計から平均を求め、条件に合う日を数える",
      arrayBase: 1,
      leadText:
        "問2：1週間の平均気温と、真夏日（30℃以上）の日数を求める。1回の繰り返しの中で、合計 goukei に足し込みながら、同時に30以上の日を natsubi で数える。平均は最後に 合計 ÷ 日数（商）で求める。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：『30以上』は >= を使う。> だとちょうど30の日が抜ける。",
      source: `Temp = [36, 25, 33, 30, 28, 29, 29]
hi = 7
goukei = 0
natsubi = 0
i を 1 から hi まで 1 ずつ増やしながら繰り返す:
  goukei = 【1】
  もし 【2】 ならば:
    natsubi = 【3】
heikin = goukei ÷ hi
表示する("平均", heikin)
表示する("真夏日", natsubi)`,
      blanks: [
        {
          label: "空欄1（goukei =）",
          options: ["goukei + Temp[i]", "goukei + i", "Temp[i]", "goukei + 1"],
          answer: 0,
        },
        {
          label: "空欄2（もし … ならば）",
          options: ["Temp[i] > 30", "Temp[i] >= 30", "Temp[i] == 30", "Temp[i] <= 30"],
          answer: 1,
        },
        {
          label: "空欄3（natsubi =）",
          options: ["natsubi + Temp[i]", "natsubi + 1", "natsubi + i", "i"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=①goukei + Temp[i], 空欄2=②Temp[i] >= 30, 空欄3=②natsubi + 1 → 平均30（合計210÷7）、真夏日3。> 30 にするとちょうど30の日が抜けて2日になってしまう。",
    },
    {
      id: "mock5-q3",
      category: CAT5,
      title: "問3 平均を上回った日数（穴埋め）",
      description: "先に平均を求め、平均より高い日を数える",
      arrayBase: 1,
      leadText:
        "問3：平均より暑かった日が何日あるかを調べたい。平均は全部の日を見ないと決まらないので、繰り返しを2回に分ける。1回目の繰り返し（記入済み）で平均 heikin を求め、2回目の繰り返しで平均より高かった日を ijou に数える。『平均より高い』は平均とちょうど同じ日を含めない（> を使う）。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。",
      source: `Temp = [36, 25, 33, 30, 28, 29, 29]
hi = 7
goukei = 0
i を 1 から hi まで 1 ずつ増やしながら繰り返す:
  goukei = goukei + Temp[i]
heikin = goukei ÷ hi
ijou = 0
i を 【1】 から hi まで 1 ずつ増やしながら繰り返す:
  もし 【2】 ならば:
    ijou = 【3】
表示する("平均より高い日数", ijou)`,
      blanks: [
        {
          label: "空欄1（2回目の繰り返しの始まり）",
          options: ["0", "1", "2", "heikin"],
          answer: 1,
        },
        {
          label: "空欄2（もし … ならば）",
          options: [
            "Temp[i] > heikin",
            "Temp[i] >= heikin",
            "Temp[i] < heikin",
            "Temp[i] >= 30",
          ],
          answer: 0,
        },
        {
          label: "空欄3（ijou =）",
          options: ["ijou + 1", "ijou + Temp[i]", "heikin + 1", "ijou + i"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=②1, 空欄2=①Temp[i] > heikin, 空欄3=①ijou + 1 → 平均は30。30より高いのは 36・33 の2日（ちょうど30の日は含めない）。平均を求めてからでないと比べられないので、繰り返しが2回必要になる。",
    },
  ],
};

// ============================================================
// 模擬問題6：成績表（多段階分岐＋文字列変換表＋切り上げ平均・標準）
// ある生徒の各科目の点数 → 評定 → 評価ラベル → 平均(切り上げ)の評価、と段階的に発展。
// ============================================================
const CAT6 = "第3問 成績表と評価";
const mock6 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題6（評定と評価）",
  problems: [
    {
      id: "mock6-q1",
      category: CAT6,
      title: "問1 評定を考える",
      description: "点数から5段階評定を手で求めてマークする",
      arrayBase: 1,
      leadText:
        "ある生徒の6教科（国語・数学・英語・理科・社会・情報）の点数が配列 Ten に入っている。点数を5段階の評定に直す。90以上=5、80以上=4、70以上=3、60以上=2、60未満=1 とする。配列の添字は1から始まる。\n\n問1：英語（3番目・61点）の評定は何になるか、手で求めて空欄【1】にマークしよう。",
      source: `Ten = [70, 85, 61, 90, 55, 88]
表示する(Ten)
表示する("英語61点の評定（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（英語61点の評定）",
          options: ["3", "1", "2", "4"],
          answer: 2,
        },
      ],
      answer:
        "空欄1=③評定2。61点は60以上70未満なので評定2。国語のちょうど70点は評定3、社会の55点は評定1になる。この『点数を段階に直す』処理を問2でプログラムにする。",
    },
    {
      id: "mock6-q2",
      category: CAT6,
      title: "問2 評定に変換する（穴埋め）",
      description: "そうでなくもし を重ねた多段階分岐",
      arrayBase: 1,
      leadText:
        "問2：各科目の点数を評定（5〜1）に変換し、配列 Hyoutei に入れる。上から順に『90以上か？』『80以上か？』…と調べ、最初に当てはまった段階で評定を決める。どれにも当てはまらなければ評定1。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：上の条件で 90以上・80以上はふるい落とされているので、次は『70以上』を調べればよい（ちょうど70点も評定3に入る）。",
      source: `Ten = [70, 85, 61, 90, 55, 88]
kamokusu = 6
Hyoutei = [0, 0, 0, 0, 0, 0]
i を 1 から kamokusu まで 1 ずつ増やしながら繰り返す:
  もし Ten[i] >= 90 ならば:
    Hyoutei[i] = 5
  そうでなくもし Ten[i] >= 80 ならば:
    Hyoutei[i] = 4
  そうでなくもし 【1】 ならば:
    Hyoutei[i] = 3
  そうでなくもし Ten[i] >= 60 ならば:
    Hyoutei[i] = 【2】
  そうでなければ:
    Hyoutei[i] = 【3】
表示する(Hyoutei)`,
      blanks: [
        {
          label: "空欄1（そうでなくもし …）",
          options: ["Ten[i] >= 60", "Ten[i] >= 70", "Ten[i] > 70", "Ten[i] >= 80"],
          answer: 1,
        },
        {
          label: "空欄2（60以上の評定）",
          options: ["2", "3", "1", "Ten[i]"],
          answer: 0,
        },
        {
          label: "空欄3（そうでなければ）",
          options: ["1", "0", "2", "Ten[i]"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=②Ten[i] >= 70, 空欄2=①2, 空欄3=①1 → Hyoutei は [3, 4, 2, 5, 1, 4]。空欄1を > 70 にすると、ちょうど70点の国語が評定2に落ちてしまう（境界値に注意）。",
    },
    {
      id: "mock6-q3",
      category: CAT6,
      title: "問3 評定を評価ラベルに直す（穴埋め）",
      description: "評定を添字にして文字列の評価表を引く",
      arrayBase: 1,
      leadText:
        "問3：問2で求めた評定（1〜5）を、S・A・B・C・D の評価ラベルに直す。評価ラベルは配列 Hyouka に入っていて、Hyouka[1]=\"D\"、Hyouka[2]=\"C\"、Hyouka[3]=\"B\"、Hyouka[4]=\"A\"、Hyouka[5]=\"S\" と、評定の値をそのまま添字にすると対応するラベルが得られる。空欄【1】【2】を埋めよ。配列の添字は1から始まる。\n\nヒント：文字と数字の対応は計算では作れないので、こういう『変換表』の配列が役に立つ。ある科目の評定は Hyoutei[i]。その値を Hyouka の添字に使う（配列の要素を別の配列の添字にする）。評価は5段階だが科目は6つある点にも注意。",
      source: `Hyoutei = [3, 4, 2, 5, 1, 4]
kamokusu = 6
Hyouka = ["D", "C", "B", "A", "S"]
Kekka = ["", "", "", "", "", ""]
i を 1 から 【1】 まで 1 ずつ増やしながら繰り返す:
  Kekka[i] = 【2】
表示する(Kekka)`,
      blanks: [
        {
          label: "空欄1（繰り返しの終わり）",
          options: ["5", "kamokusu", "kamokusu - 1", "要素数(Hyouka)"],
          answer: 1,
        },
        {
          label: "空欄2（Kekka[i] =）",
          options: [
            "Hyouka[Hyoutei[i]]",
            "Hyouka[i]",
            "Hyoutei[i]",
            "Hyoutei[Hyouka[i]]",
          ],
          answer: 0,
        },
      ],
      answer:
        "空欄1=②kamokusu, 空欄2=①Hyouka[Hyoutei[i]]（評定→評価ラベルの変換表引き）→ Kekka は [B, A, C, S, D, A]。Hyouka[i] にすると i=6 で5段階の表からはみ出してエラーになる（科目数と段階数は別物）。",
    },
    {
      id: "mock6-q4",
      category: CAT6,
      title: "問4 評定平均(切り上げ)と評価（穴埋め）",
      description: "各科目の評定を平均し、切り上げて評価に直す",
      arrayBase: 1,
      leadText:
        "問4：問2・問3で各科目の評定（1〜5）を求めた。その評定の平均を端数切り上げで求め、対応する評価ラベルを表示する。a ÷ b の商は切り捨てなので、切り上げは (a + b - 1) ÷ b という式で求められる。空欄【1】【2】を埋めよ。配列の添字は1から始まる。",
      source: `Hyoutei = [3, 4, 2, 5, 1, 4]
kamokusu = 6
Hyouka = ["D", "C", "B", "A", "S"]
goukei = 0
i を 1 から kamokusu まで 1 ずつ増やしながら繰り返す:
  goukei = goukei + Hyoutei[i]
heikin = 【1】
表示する("評定平均（端数切り上げ）", heikin)
表示する("評価", 【2】)`,
      blanks: [
        {
          label: "空欄1（heikin ＝端数切り上げの平均）",
          options: [
            "(goukei + kamokusu - 1) ÷ kamokusu",
            "goukei ÷ kamokusu",
            "goukei / kamokusu",
            "(goukei + 1) ÷ kamokusu",
          ],
          answer: 0,
        },
        {
          label: "空欄2（評価）",
          options: ["Hyouka[heikin]", "Hyouka", "heikin", "Hyouka[goukei]"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①(goukei + kamokusu - 1) ÷ kamokusu, 空欄2=①Hyouka[heikin] → 評定の合計19、端数切り上げの平均4（19÷6=3.17…を切り上げ）、評価A。goukei ÷ kamokusu だと3（切り捨て）で評価Bになってしまう。切り上げた評定平均はそのまま評価ラベルの添字に使える点が要。",
    },
  ],
};

// ============================================================
// 模擬問題7：会員番号の二分探索（while・÷2・探索回数・標準〜やや難）
// ============================================================
const CAT7 = "第3問 会員番号の二分探索";
const mock7 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題7（二分探索）",
  problems: [
    {
      id: "mock7-q1",
      category: CAT7,
      title: "問1 まん中を調べる",
      description: "最初に比較する要素の位置を手で求めてマークする",
      arrayBase: 1,
      leadText:
        "図書館の会員番号が小さい順に並んだ配列 Kaiin から、目的の番号を『二分探索』で探す。二分探索は、探す範囲のまん中の要素と比べて、範囲を半分に絞っていく方法。配列の添字は1から始まる。\n\n問1：範囲が1番目〜8番目のとき、最初に比べる『まん中』は何番目か。まん中の位置は (1 + 8) ÷ 2（÷は商）で求める。手で計算して空欄【1】にマークしよう。",
      source: `Kaiin = [103, 128, 145, 167, 182, 199, 210, 234]
表示する(Kaiin)
表示する("最初に調べる位置（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（最初に調べる位置）",
          options: ["4", "5", "3", "8"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①4番目（(1+8)÷2 は 9÷2 の商で 4）。その要素 Kaiin[4]=167 と目的の番号を比べ、大小で範囲を半分に絞る。この手順を問2でプログラムにする。",
    },
    {
      id: "mock7-q2",
      category: CAT7,
      title: "問2 二分探索で位置を求める（穴埋め）",
      description: "lo〜hi の範囲をまん中で半分に絞る",
      arrayBase: 1,
      leadText:
        "問2：番号 target を二分探索で探し、見つかった位置 basho を表示する。探索範囲の下端 lo と上端 hi を持ち、まん中 mid を調べる。見つかったら位置を記録して繰り返しを終える。mid の値が小さすぎたら下端を右へ、大きすぎたら上端を左へ動かす。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：見つけた『位置』とは添字のこと。まん中の位置は商（÷）で求める。",
      source: `Kaiin = [103, 128, 145, 167, 182, 199, 210, 234]
kosu = 8
target = 210
lo = 1
hi = kosu
basho = 0
lo <= hi の間繰り返す:
  mid = 【1】
  もし Kaiin[mid] == target ならば:
    basho = 【2】
    lo = hi + 1
  そうでなくもし Kaiin[mid] < target ならば:
    lo = 【3】
  そうでなければ:
    hi = mid - 1
表示する("位置", basho)`,
      blanks: [
        {
          label: "空欄1（mid =）",
          options: ["(lo + hi) ÷ 2", "(lo + hi) / 2", "(lo + hi) % 2", "lo + hi ÷ 2"],
          answer: 0,
        },
        {
          label: "空欄2（basho =）",
          options: ["mid", "hi", "Kaiin[mid]", "mid + 1"],
          answer: 0,
        },
        {
          label: "空欄3（lo =）",
          options: ["mid - 1", "mid + 1", "lo", "hi"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=①(lo + hi) ÷ 2, 空欄2=①mid, 空欄3=②mid + 1 → 位置7（Kaiin[7]=210）。まん中の位置は商で求めるので / ではなく ÷。mid はもう調べ終わっているので、範囲は mid+1 から始める（mid や mid-1 だと同じ所を調べ続けて終わらない）。",
    },
    {
      id: "mock7-q3",
      category: CAT7,
      title: "問3 比較の回数を数える（穴埋め）",
      description: "何回でたどり着くかを kaisu で数える",
      arrayBase: 1,
      leadText:
        "問3：二分探索で target=128 を探すとき、まん中と比べる回数（くり返しの回数）を kaisu に数えて表示する。くり返しに入るたびに1回数える。また、見つかったときは lo を hi より大きくして繰り返しを終える。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：8個の中から2回で見つかる。線形探索（前から順に見る）と比べてどれだけ速いか考えよう。",
      source: `Kaiin = [103, 128, 145, 167, 182, 199, 210, 234]
kosu = 8
target = 128
lo = 1
hi = kosu
basho = 0
kaisu = 0
lo <= hi の間繰り返す:
  kaisu = 【1】
  mid = (lo + hi) ÷ 2
  もし Kaiin[mid] == target ならば:
    basho = mid
    lo = 【2】
  そうでなくもし Kaiin[mid] < target ならば:
    lo = mid + 1
  そうでなければ:
    hi = 【3】
表示する("位置", basho)
表示する("比較回数", kaisu)`,
      blanks: [
        {
          label: "空欄1（kaisu =）",
          options: ["kaisu + 1", "kaisu + mid", "mid", "kaisu + basho"],
          answer: 0,
        },
        {
          label: "空欄2（見つかったとき lo =）",
          options: ["mid + 1", "hi + 1", "lo + 1", "hi"],
          answer: 1,
        },
        {
          label: "空欄3（hi =）",
          options: ["mid - 1", "mid + 1", "hi - 1", "lo - 1"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①kaisu + 1, 空欄2=②hi + 1（lo が hi を超えると『lo <= hi の間』が成り立たなくなり繰り返しが終わる）, 空欄3=①mid - 1 → 位置2・比較回数2。1回目は mid=4（167>128）で上端を3へ、2回目は mid=2 で発見。8個でも2回、1000個でも10回ほどで見つかるのが二分探索の強み。",
    },
  ],
};

// ============================================================
// 模擬問題8：記録の並べ替え（選択ソート・中央値・やや難）
// ============================================================
const CAT8 = "第3問 記録の並べ替え";
const mock8 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題8（整列・選択ソート）",
  problems: [
    {
      id: "mock8-q1",
      category: CAT8,
      title: "問1 1位の記録を見つける",
      description: "最大の記録を手で見つけてマークする",
      arrayBase: 1,
      leadText:
        "5人の選手の記録（点）が配列 Kiroku に入っている。この記録を大きい順（降順）に並べ替えて順位表を作りたい。配列の添字は1から始まる。\n\n問1：まず1位（最大の記録）はいくつか、手で見つけて空欄【1】にマークしよう。",
      source: `Kiroku = [45, 52, 38, 60, 49]
表示する(Kiroku)
表示する("1位の記録（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（1位の記録）",
          options: ["52", "60", "49", "45"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②60（4番目の選手）。『残りの中から最大を選んで前に置く』をくり返す選択ソートを問2でプログラムにする。",
    },
    {
      id: "mock8-q2",
      category: CAT8,
      title: "問2 大きい順に並べ替える（穴埋め）",
      description: "選択ソートで降順に整列する",
      arrayBase: 1,
      leadText:
        "問2：選択ソートで Kiroku を降順（大きい順）に並べ替える。i番目の位置を決めるために、まず『今の候補』としてi番目自身を覚え、その後ろから最大の要素を探して（位置を saidai に）、i番目と交換する。交換には一時変数 tmp を使う。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：降順なので『より大きい』ものを探す。交換は3手（tmp に退避 → 上書き → tmp を戻す）。",
      source: `Kiroku = [45, 52, 38, 60, 49]
ninzu = 5
i を 1 から ninzu - 1 まで 1 ずつ増やしながら繰り返す:
  saidai = 【1】
  j を i + 1 から ninzu まで 1 ずつ増やしながら繰り返す:
    もし 【2】 ならば:
      saidai = j
  tmp = Kiroku[i]
  Kiroku[i] = Kiroku[saidai]
  Kiroku[saidai] = 【3】
表示する(Kiroku)`,
      blanks: [
        {
          label: "空欄1（saidai の最初の値）",
          options: ["i", "1", "ninzu", "j"],
          answer: 0,
        },
        {
          label: "空欄2（もし … ならば）",
          options: [
            "Kiroku[j] < Kiroku[saidai]",
            "Kiroku[j] > Kiroku[saidai]",
            "Kiroku[j] > Kiroku[i]",
            "j > saidai",
          ],
          answer: 1,
        },
        {
          label: "空欄3（Kiroku[saidai] =）",
          options: ["Kiroku[i]", "tmp", "Kiroku[saidai]", "saidai"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=①i, 空欄2=②Kiroku[j] > Kiroku[saidai], 空欄3=②tmp → Kiroku は [60, 52, 49, 45, 38]。比較相手は『今までで最大の候補 Kiroku[saidai]』であって Kiroku[i] ではない点、交換の最後に tmp（退避しておいた元の値）を戻す点が要。",
    },
    {
      id: "mock8-q3",
      category: CAT8,
      title: "問3 中央値と範囲を求める（穴埋め）",
      description: "まん中の順位の式と、最小値の添字を考える",
      arrayBase: 1,
      leadText:
        "問3：降順に並べ替えた後の Kiroku から、中央値（まん中の順位の記録）と範囲（最大値−最小値）を求める。まん中の順位は人数から計算する。降順なので最大値は先頭 Kiroku[1]、最小値は末尾にある。空欄【1】【2】を埋めよ。配列の添字は1から始まる。\n\nヒント：人数が5なら、まん中は3番目。まん中の順位を式で表すとどうなるか。また、添字が1から始まるとき、末尾（最小値）の添字は ninzu か ninzu − 1 か、よく考えよう。",
      source: `Kiroku = [60, 52, 49, 45, 38]
ninzu = 5
mannaka = 【1】
chuuou = Kiroku[mannaka]
haba = Kiroku[1] - Kiroku[【2】]
表示する("中央値", chuuou)
表示する("範囲", haba)`,
      blanks: [
        {
          label: "空欄1（mannaka =）",
          options: ["ninzu ÷ 2", "(ninzu + 1) ÷ 2", "(ninzu - 1) ÷ 2", "ninzu"],
          answer: 1,
        },
        {
          label: "空欄2（Kiroku[ … ]＝最小値）",
          options: ["ninzu - 1", "ninzu", "1", "mannaka"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②(ninzu + 1) ÷ 2（=3番目）, 空欄2=②ninzu → 中央値49、範囲22（最大60 − 最小 Kiroku[5]=38）。末尾の添字は ninzu−1 ではなく ninzu（1始まりで要素数ぶんの位置）。",
    },
  ],
};

// ============================================================
// 模擬問題9：映画館の座席表（2次元配列・条件集計・同数タイあり・標準〜やや難）
// ============================================================
const CAT9 = "第3問 映画館の座席表";
const mock9 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題9（2次元配列・座席）",
  problems: [
    {
      id: "mock9-q1",
      category: CAT9,
      title: "問1 空席を数える",
      description: "1列目の空席を手で数えてマークする",
      arrayBase: 1,
      leadText:
        "映画館の座席の予約状況を2次元配列 Seat で表す。Seat[i][j] が 1 なら『予約済み』、0 なら『空席』で、i は列（行）、j はその中の席番号。列は3つ、各列に席は4つある。配列の添字は1から始まる。\n\n問1：1列目（Seat の1行目）の空席が何席あるか、手で数えて空欄【1】にマークしよう。",
      source: `Seat = [[1, 0, 1, 0], [0, 0, 1, 0], [0, 1, 0, 0]]
表示する(Seat)
表示する("1列目の空席数（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（1列目の空席数）",
          options: ["2", "1", "3", "4"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①2席。1行目 [1, 0, 1, 0] の中の 0 が2つ。『各列の 0 の個数＝その列の空席数』を問2でプログラムにする。",
    },
    {
      id: "mock9-q2",
      category: CAT9,
      title: "問2 列ごとの空席数（穴埋め）",
      description: "2次元配列を二重ループで走査して数える",
      arrayBase: 1,
      leadText:
        "問2：各列の空席数を配列 Aki に集計する。外側で列 i、内側でその列の席 j を順に見て、Seat[i][j] が 0（空席）なら Aki[i] を1増やす。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。\n\nヒント：内側の繰り返しは『その列の席の数』ぶん回る。列の数と席の数を取り違えないように。",
      source: `Seat = [[1, 0, 1, 0], [0, 0, 1, 0], [0, 1, 0, 0]]
retu = 3
seki = 4
Aki = [0, 0, 0]
i を 1 から retu まで 1 ずつ増やしながら繰り返す:
  j を 1 から 【1】 まで 1 ずつ増やしながら繰り返す:
    もし 【2】 ならば:
      Aki[i] = 【3】
表示する(Aki)`,
      blanks: [
        {
          label: "空欄1（内側の繰り返しの終わり）",
          options: ["retu", "seki", "seki - 1", "i"],
          answer: 1,
        },
        {
          label: "空欄2（もし … ならば）",
          options: [
            "Seat[i][j] == 1",
            "Seat[j][i] == 0",
            "Seat[i][j] == 0",
            "i == j",
          ],
          answer: 2,
        },
        {
          label: "空欄3（Aki[i] =）",
          options: ["Aki[i] + 1", "Aki[j] + 1", "Aki[i] + Seat[i][j]", "j"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=②seki, 空欄2=③Seat[i][j] == 0, 空欄3=①Aki[i] + 1 → Aki は [2, 3, 3]（1列目2席・2列目3席・3列目3席）。内側は席の数 seki だけ回る。Seat[j][i] と書くと行と列が入れ替わり、j=4 で範囲外になる。",
    },
    {
      id: "mock9-q3",
      category: CAT9,
      title: "問3 最も空いている列（穴埋め）",
      description: "空席が最多の列とその席数を求める（同数は前の列）",
      arrayBase: 1,
      leadText:
        "問3：問2で求めた列ごとの空席数 Aki をもとに、最も空席が多い列の番号 hiroi とその空席数を表示する。最初は1列目を仮に最多とし、2列目以降と比べて『より多ければ』更新する。今回のデータでは2列目と3列目が同数（3席）だが、同数のときはスクリーンに近い前の列（番号の小さい列）を選ぶ規則とする。空欄【1】〜【3】を埋めよ。配列の添字は1から始まる。",
      source: `Aki = [2, 3, 3]
retu = 3
hiroi = 1
i を 2 から retu まで 1 ずつ増やしながら繰り返す:
  もし 【1】 ならば:
    hiroi = 【2】
表示する("最も空いた列", hiroi)
表示する("空席数", 【3】)`,
      blanks: [
        {
          label: "空欄1（もし … ならば）",
          options: [
            "Aki[i] > Aki[hiroi]",
            "Aki[i] >= Aki[hiroi]",
            "Aki[i] < Aki[hiroi]",
            "i > hiroi",
          ],
          answer: 0,
        },
        {
          label: "空欄2（hiroi =）",
          options: ["Aki[i]", "i", "retu", "i - 1"],
          answer: 1,
        },
        {
          label: "空欄3（空席数の表示）",
          options: ["Aki[hiroi]", "hiroi", "Aki[1]", "Aki[hiroi - 1]"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①Aki[i] > Aki[hiroi], 空欄2=②i, 空欄3=①Aki[hiroi] → 最も空いた列は2列目・空席数3。2列目と3列目は同数だが、比較が >（より大きい）なので先に見つかった2列目が残る。>= にすると3列目に更新されて規則に反する。",
    },
  ],
};

// ============================================================
// 模擬問題10：拡散のシミュレーション（while・累積・総合・やや難）
// ============================================================
const CAT10 = "第3問 拡散のシミュレーション";
const mock10 = {
  format: "coding-sim-problemset",
  version: 1,
  title: "模擬問題10（シミュレーション）",
  problems: [
    {
      id: "mock10-q1",
      category: CAT10,
      title: "問1 何日目にいくつになる？",
      description: "毎日3倍に増える値を手でたどってマークする",
      arrayBase: 1,
      leadText:
        "あるSNSの投稿が拡散していく様子を考える。1日目の閲覧数は100で、翌日からは前日の3倍に増えるとする。\n\n問1：3日目の閲覧数はいくつか、手で計算して空欄【1】にマークしよう。（1日目100 → 2日目 → 3日目）",
      source: `etsuran = 100
baisu = 3
表示する("初日", etsuran)
表示する("3日目の閲覧数（あなたの答え）", 【1】)`,
      blanks: [
        {
          label: "空欄1（3日目の閲覧数）",
          options: ["300", "900", "600", "2700"],
          answer: 1,
        },
      ],
      answer:
        "空欄1=②900。1日目100 → 2日目300 → 3日目900（毎日3倍）。『目標を超えるまで3倍をくり返す』処理を問2でプログラムにする。",
    },
    {
      id: "mock10-q2",
      category: CAT10,
      title: "問2 目標を超える日を求める（穴埋め）",
      description: "条件繰り返し（while）で日数を数える",
      arrayBase: 1,
      leadText:
        "問2：閲覧数が目標 mokuhyou（10000）を初めて超えるのは何日目かを求める。何回くり返すか事前に分からないので、回数指定ではなく『条件が成り立つ間くり返す』形を使う。閲覧数 etsuran が目標未満の間、3倍にして日数 hi を1増やす。空欄【1】〜【3】を埋めよ。配列は使わない。\n\nヒント：hi は最初 1（初日）で、3倍にするたびに1日進む。くり返しを続ける条件（やめる条件ではない）を考えよう。",
      source: `etsuran = 100
hi = 1
mokuhyou = 10000
【1】 の間繰り返す:
  etsuran = 【2】
  hi = 【3】
表示する("日数", hi)
表示する("閲覧数", etsuran)`,
      blanks: [
        {
          label: "空欄1（… の間繰り返す）",
          options: [
            "etsuran < mokuhyou",
            "etsuran > mokuhyou",
            "hi < mokuhyou",
            "etsuran >= mokuhyou",
          ],
          answer: 0,
        },
        {
          label: "空欄2（etsuran =）",
          options: ["etsuran + 3", "etsuran × 3", "etsuran × hi", "etsuran ÷ 3"],
          answer: 1,
        },
        {
          label: "空欄3（hi =）",
          options: ["hi + 1", "hi + 3", "hi × 3", "hi + etsuran"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=①etsuran < mokuhyou（『目標未満の間』続ける）, 空欄2=②etsuran × 3, 空欄3=①hi + 1 → 日数6・閲覧数24300。100→300→900→2700→8100→24300 で6日目に初めて1万を超える。",
    },
    {
      id: "mock10-q3",
      category: CAT10,
      title: "問3 累計の閲覧数（穴埋め）",
      description: "各日の閲覧数を足し合わせていく",
      arrayBase: 1,
      leadText:
        "問3：目標を超えるまでの『累計』閲覧数（毎日の閲覧数の合計）を求める。くり返しの中では『3倍にした後のその日の閲覧数』を累計 ruikei に足していくので、くり返しに入る前の ruikei には初日ぶんを入れておく必要がある。空欄【1】〜【3】を埋めよ。配列は使わない。",
      source: `etsuran = 100
hi = 1
ruikei = 【1】
mokuhyou = 10000
etsuran < mokuhyou の間繰り返す:
  etsuran = etsuran × 3
  hi = hi + 1
  ruikei = 【2】
表示する("累計", ruikei)
表示する("日数", 【3】)`,
      blanks: [
        {
          label: "空欄1（ruikei の最初の値）",
          options: ["0", "100", "1", "mokuhyou"],
          answer: 1,
        },
        {
          label: "空欄2（ruikei =）",
          options: ["ruikei + etsuran", "ruikei + hi", "ruikei × 3", "etsuran"],
          answer: 0,
        },
        {
          label: "空欄3（表示する(\"日数\", …)）",
          options: ["hi", "ruikei", "etsuran", "mokuhyou"],
          answer: 0,
        },
      ],
      answer:
        "空欄1=②100（初日ぶん。0にすると初日が抜けて36300になる）, 空欄2=①ruikei + etsuran, 空欄3=①hi → 累計36400・日数6（100+300+900+2700+8100+24300）。",
    },
  ],
};

// ---- 出力 ----
const mocks = [mock1, mock2, mock3, mock4, mock5, mock6, mock7, mock8, mock9, mock10];
mkdirSync(resolve(root, "presets"), { recursive: true });
mocks.forEach((set, idx) => {
  const n = idx + 1;
  const json = JSON.stringify(set, null, 2) + "\n";
  writeFileSync(resolve(root, `src/samples/mock${n}.json`), json);
  writeFileSync(resolve(root, `presets/情報I-模擬問題${n}.json`), json);
  console.log(`wrote mock${n}: ${set.problems.length} problems (${set.title})`);
});
