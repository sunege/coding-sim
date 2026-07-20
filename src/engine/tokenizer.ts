// 字句解析。共通テスト用プログラム表記（現行）をトークン列へ変換する。
// インデントに基づくブロック構造のため、Python風に INDENT/DEDENT を生成する。

export type TokenType =
  // 構造
  | "NEWLINE"
  | "INDENT"
  | "DEDENT"
  | "EOF"
  // リテラル/識別子
  | "NUMBER"
  | "STRING"
  | "IDENT"
  // 記号
  | "ASSIGN" // =
  | "EQ" // ==
  | "NE" // !=
  | "GE" // >=
  | "LE" // <=
  | "GT" // >
  | "LT" // <
  | "PLUS" // +
  | "MINUS" // -
  | "TIMES" // ×（* も同義）
  | "DIVIDE" // ÷（整数の商）
  | "SLASH" // /（実数の除算）
  | "MOD" // %
  | "LPAREN"
  | "RPAREN"
  | "LBRACKET"
  | "RBRACKET"
  | "COMMA"
  | "COLON"
  | "AND"
  | "OR"
  | "NOT"
  // 日本語キーワード
  | "MOSHI" // もし
  | "NARABA" // ならば
  | "ELSE" // そうでなければ
  | "ELSEIF" // そうでなくもし
  | "WO" // を
  | "KARA" // から
  | "MADE" // まで
  | "FOR_UP" // ずつ増やしながら繰り返す
  | "FOR_DOWN" // ずつ減らしながら繰り返す
  | "WHILE" // の間繰り返す
  | "PRINT" // 表示する
  | "FUNC"; // 組み込み関数名（要素数・最大値・最小値・乱数）

export interface Token {
  type: TokenType;
  value: string;
  line: number; // 1始まり
  col: number; // 行内の開始列（0始まり、行頭の字下げ含む）
  end: number; // 行内の終了列（排他的）
}

export class TokenizeError extends Error {
  constructor(public line: number, message: string) {
    super(message);
    this.name = "TokenizeError";
  }
}

// 日本語キーワード（長いものから順に最長一致させる）
const KEYWORDS: [string, TokenType][] = [
  ["ずつ増やしながら繰り返す", "FOR_UP"],
  ["ずつ減らしながら繰り返す", "FOR_DOWN"],
  ["の間繰り返す", "WHILE"],
  ["そうでなくもし", "ELSEIF"],
  ["そうでなければ", "ELSE"],
  ["かつ", "AND"],
  ["または", "OR"],
  ["表示する", "PRINT"],
  ["ならば", "NARABA"],
  ["もし", "MOSHI"],
  ["から", "KARA"],
  ["まで", "MADE"],
  ["を", "WO"],
];

// 組み込み関数名（式の中で関数呼び出しとして使う）
const FUNCTIONS = ["要素数", "最大値", "最小値", "乱数"];

const isSpace = (ch: string) => ch === " " || ch === "\t" || ch === "　";
const isDigit = (ch: string) => ch >= "0" && ch <= "9";
const isAsciiLetter = (ch: string) =>
  (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const lines = source.split("\n");
  const indentStack: number[] = [0];

  for (let li = 0; li < lines.length; li++) {
    const lineNo = li + 1;
    const raw = lines[li];

    // 先頭インデント幅を数える（半角/全角スペース・タブを各1単位として相対比較）
    let indent = 0;
    while (indent < raw.length && isSpace(raw[indent])) indent++;
    const content = raw.slice(indent);

    // 空行・コメント行はインデントに影響させずスキップ
    const trimmed = content.trimStart();
    if (trimmed === "" || trimmed.startsWith("#")) continue;

    // インデントの増減を INDENT/DEDENT に変換
    const top = indentStack[indentStack.length - 1];
    if (indent > top) {
      indentStack.push(indent);
      tokens.push(struct("INDENT", lineNo));
    } else if (indent < top) {
      while (indentStack.length > 1 && indentStack[indentStack.length - 1] > indent) {
        indentStack.pop();
        tokens.push(struct("DEDENT", lineNo));
      }
      if (indentStack[indentStack.length - 1] !== indent) {
        throw new TokenizeError(lineNo, "インデントが揃っていません");
      }
    }

    tokenizeContent(content, lineNo, indent, tokens);
    tokens.push(struct("NEWLINE", lineNo));
  }

  // 残ったインデントを閉じる
  const lastLine = lines.length;
  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push(struct("DEDENT", lastLine));
  }
  tokens.push(struct("EOF", lastLine));
  return tokens;
}

// 構造トークン（列位置は使わないので 0）
const struct = (type: TokenType, line: number): Token => ({
  type,
  value: "",
  line,
  col: 0,
  end: 0,
});

function tokenizeContent(
  content: string,
  lineNo: number,
  colOffset: number,
  tokens: Token[]
): void {
  let i = 0;
  const push = (type: TokenType, value: string, start: number, stop: number) =>
    tokens.push({ type, value, line: lineNo, col: colOffset + start, end: colOffset + stop });

  while (i < content.length) {
    const ch = content[i];

    if (isSpace(ch)) {
      i++;
      continue;
    }
    if (ch === "#") break; // 行コメント

    const start = i; // トークンの開始列（content内）

    // 文字列リテラル
    if (ch === '"') {
      let j = i + 1;
      let str = "";
      while (j < content.length && content[j] !== '"') {
        str += content[j];
        j++;
      }
      if (j >= content.length) {
        throw new TokenizeError(lineNo, "文字列が閉じられていません");
      }
      i = j + 1;
      push("STRING", str, start, i);
      continue;
    }

    // 数値（整数、および 0.5 のような小数）
    if (isDigit(ch)) {
      let j = i;
      while (j < content.length && isDigit(content[j])) j++;
      // 小数点の直後が数字のときだけ小数として取り込む（"1." や範囲添字と衝突させない）
      if (content[j] === "." && isDigit(content[j + 1])) {
        j++;
        while (j < content.length && isDigit(content[j])) j++;
      }
      push("NUMBER", content.slice(i, j), start, j);
      i = j;
      continue;
    }

    // 識別子 / and・or・not
    if (isAsciiLetter(ch)) {
      let j = i;
      while (
        j < content.length &&
        (isAsciiLetter(content[j]) || isDigit(content[j]))
      )
        j++;
      const word = content.slice(i, j);
      const t: TokenType =
        word === "and" ? "AND" : word === "or" ? "OR" : word === "not" ? "NOT" : "IDENT";
      push(t, word, start, j);
      i = j;
      continue;
    }

    // 2文字記号
    const two = content.slice(i, i + 2);
    const twoMap: Partial<Record<string, TokenType>> = {
      "==": "EQ",
      "!=": "NE",
      ">=": "GE",
      "<=": "LE",
    };
    if (twoMap[two]) {
      push(twoMap[two]!, two, start, i + 2);
      i += 2;
      continue;
    }

    // 1文字記号
    const single: Record<string, TokenType> = {
      "=": "ASSIGN",
      ">": "GT",
      "<": "LT",
      "+": "PLUS",
      "-": "MINUS",
      "×": "TIMES",
      "*": "TIMES",
      "÷": "DIVIDE",
      "/": "SLASH",
      "%": "MOD",
      "(": "LPAREN",
      ")": "RPAREN",
      "[": "LBRACKET",
      "]": "RBRACKET",
      ",": "COMMA",
      ":": "COLON",
    };
    if (single[ch]) {
      push(single[ch], ch, start, i + 1);
      i++;
      continue;
    }

    // 組み込み関数名
    const fn = FUNCTIONS.find((word) => content.startsWith(word, i));
    if (fn) {
      push("FUNC", fn, start, i + fn.length);
      i += fn.length;
      continue;
    }

    // 日本語キーワード（最長一致）
    const kw = KEYWORDS.find(([word]) => content.startsWith(word, i));
    if (kw) {
      push(kw[1], kw[0], start, i + kw[0].length);
      i += kw[0].length;
      continue;
    }

    throw new TokenizeError(lineNo, `解釈できない文字です: 「${ch}」`);
  }
}
