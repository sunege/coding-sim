// 構文解析。トークン列を AST へ変換する再帰下降パーサ。
import { Token, TokenType } from "./tokenizer";
import {
  Program,
  Stmt,
  Expr,
  IfStmt,
  ForStmt,
} from "./ast";

export class ParseError extends Error {
  constructor(public line: number, message: string) {
    super(message);
    this.name = "ParseError";
  }
}

const COMPARE_OPS: Partial<Record<TokenType, string>> = {
  EQ: "==",
  NE: "!=",
  GE: ">=",
  LE: "<=",
  GT: ">",
  LT: "<",
};

export function parse(tokens: Token[]): Program {
  return new Parser(tokens).parseProgram();
}

class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }
  private at(type: TokenType): boolean {
    return this.peek().type === type;
  }
  private advance(): Token {
    return this.tokens[this.pos++];
  }
  private expect(type: TokenType, label: string): Token {
    if (!this.at(type)) {
      throw new ParseError(this.peek().line, `${label}が必要です`);
    }
    return this.advance();
  }

  // 直前に消費したトークンの終了列
  private prevEnd(): number {
    return this.tokens[this.pos - 1].end;
  }
  // 連続する添字 [i] や [i][j] を解析する（少なくとも1つ）
  private parseIndices(): Expr[] {
    const indices: Expr[] = [];
    while (this.at("LBRACKET")) {
      this.advance();
      indices.push(this.parseExpr());
      this.expect("RBRACKET", "「]」");
    }
    return indices;
  }

  // 次の式の開始列を起点に式を解析し、列範囲を返す
  private parseExprSpan(): { expr: Expr; span: [number, number] } {
    const startCol = this.peek().col;
    const expr = this.parseExpr();
    return { expr, span: [startCol, this.prevEnd()] };
  }

  parseProgram(): Program {
    const stmts: Stmt[] = [];
    while (!this.at("EOF")) {
      if (this.at("NEWLINE")) {
        this.advance();
        continue;
      }
      stmts.push(this.parseStatement());
    }
    return stmts;
  }

  // 現在の論理行（NEWLINE まで）に指定タイプのトークンが含まれるか
  private lineHas(...types: TokenType[]): boolean {
    let i = this.pos;
    while (i < this.tokens.length) {
      const t = this.tokens[i].type;
      if (t === "NEWLINE" || t === "EOF") break;
      if (types.includes(t)) return true;
      i++;
    }
    return false;
  }

  private parseStatement(): Stmt {
    const tok = this.peek();
    if (tok.type === "MOSHI") return this.parseIf();
    if (tok.type === "PRINT") return this.parsePrint();
    if (this.lineHas("FOR_UP", "FOR_DOWN")) return this.parseFor();
    if (this.lineHas("WHILE")) return this.parseWhile();
    if (tok.type === "IDENT" && this.lineHas("ASSIGN")) return this.parseAssign();
    throw new ParseError(tok.line, "文として解釈できません");
  }

  private parseBlock(): Stmt[] {
    this.expect("NEWLINE", "改行");
    this.expect("INDENT", "字下げされたブロック");
    const body: Stmt[] = [];
    while (!this.at("DEDENT") && !this.at("EOF")) {
      if (this.at("NEWLINE")) {
        this.advance();
        continue;
      }
      body.push(this.parseStatement());
    }
    if (this.at("DEDENT")) this.advance();
    return body;
  }

  private parseAssign(): Stmt {
    const nameTok = this.expect("IDENT", "変数名");
    if (this.at("LBRACKET")) {
      const indices = this.parseIndices();
      this.expect("ASSIGN", "「=」");
      const { expr, span } = this.parseExprSpan();
      this.expect("NEWLINE", "改行");
      return {
        kind: "ArrayAssign",
        line: nameTok.line,
        name: nameTok.value,
        indices,
        expr,
        exprSpan: span,
      };
    }
    this.expect("ASSIGN", "「=」");
    const { expr, span } = this.parseExprSpan();
    this.expect("NEWLINE", "改行");
    return { kind: "Assign", line: nameTok.line, name: nameTok.value, expr, exprSpan: span };
  }

  private parseFor(): ForStmt {
    const varTok = this.expect("IDENT", "繰り返し変数");
    this.expect("WO", "「を」");
    const from = this.parseExpr();
    this.expect("KARA", "「から」");
    const to = this.parseExpr();
    this.expect("MADE", "「まで」");
    const step = this.parseExpr();
    let direction: "up" | "down";
    if (this.at("FOR_UP")) direction = "up";
    else if (this.at("FOR_DOWN")) direction = "down";
    else throw new ParseError(this.peek().line, "「ずつ増やしながら繰り返す」が必要です");
    this.advance();
    this.expect("COLON", "「:」");
    const body = this.parseBlock();
    return {
      kind: "For",
      line: varTok.line,
      varName: varTok.value,
      from,
      to,
      step,
      direction,
      body,
    };
  }

  private parseWhile(): Stmt {
    const line = this.peek().line;
    const { expr: cond, span: condSpan } = this.parseExprSpan();
    this.expect("WHILE", "「の間繰り返す」");
    this.expect("COLON", "「:」");
    const body = this.parseBlock();
    return { kind: "While", line, cond, condSpan, body };
  }

  private parseIf(): IfStmt {
    const startLine = this.peek().line;
    const branches: IfStmt["branches"] = [];

    const moshi = this.expect("MOSHI", "「もし」");
    let parsed = this.parseExprSpan();
    this.expect("NARABA", "「ならば」");
    this.expect("COLON", "「:」");
    branches.push({
      line: moshi.line,
      cond: parsed.expr,
      condSpan: parsed.span,
      body: this.parseBlock(),
    });

    let elseBody: Stmt[] | undefined;
    while (this.at("ELSEIF") || this.at("ELSE")) {
      if (this.at("ELSEIF")) {
        // そうでなくもし <条件> ならば:
        const e = this.advance();
        parsed = this.parseExprSpan();
        this.expect("NARABA", "「ならば」");
        this.expect("COLON", "「:」");
        branches.push({
          line: e.line,
          cond: parsed.expr,
          condSpan: parsed.span,
          body: this.parseBlock(),
        });
        continue;
      }
      // ELSE
      this.advance();
      if (this.at("MOSHI")) {
        // 「そうでなければ もし」も else-if として許容（互換）
        const m = this.advance();
        parsed = this.parseExprSpan();
        this.expect("NARABA", "「ならば」");
        this.expect("COLON", "「:」");
        branches.push({
          line: m.line,
          cond: parsed.expr,
          condSpan: parsed.span,
          body: this.parseBlock(),
        });
      } else {
        this.expect("COLON", "「:」");
        elseBody = this.parseBlock();
        break;
      }
    }
    return { kind: "If", line: startLine, branches, elseBody };
  }

  private parsePrint(): Stmt {
    const tok = this.expect("PRINT", "「表示する」");
    this.expect("LPAREN", "「(」");
    const args: Expr[] = [];
    const argSpans: [number, number][] = [];
    const pushArg = () => {
      const { expr, span } = this.parseExprSpan();
      args.push(expr);
      argSpans.push(span);
    };
    if (!this.at("RPAREN")) {
      pushArg();
      while (this.at("COMMA")) {
        this.advance();
        pushArg();
      }
    }
    this.expect("RPAREN", "「)」");
    this.expect("NEWLINE", "改行");
    return { kind: "Print", line: tok.line, args, argSpans };
  }

  // ---- 式（優先順位順） ----
  private parseExpr(): Expr {
    return this.parseOr();
  }
  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.at("OR")) {
      const t = this.advance();
      left = { kind: "Binary", line: t.line, op: "or", left, right: this.parseAnd() };
    }
    return left;
  }
  private parseAnd(): Expr {
    let left = this.parseNot();
    while (this.at("AND")) {
      const t = this.advance();
      left = { kind: "Binary", line: t.line, op: "and", left, right: this.parseNot() };
    }
    return left;
  }
  private parseNot(): Expr {
    if (this.at("NOT")) {
      const t = this.advance();
      return { kind: "Unary", line: t.line, op: "not", operand: this.parseNot() };
    }
    return this.parseComparison();
  }
  private parseComparison(): Expr {
    let left = this.parseAdd();
    const op = COMPARE_OPS[this.peek().type];
    if (op) {
      const t = this.advance();
      left = { kind: "Binary", line: t.line, op, left, right: this.parseAdd() };
    }
    return left;
  }
  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.at("PLUS") || this.at("MINUS")) {
      const t = this.advance();
      const op = t.type === "PLUS" ? "+" : "-";
      left = { kind: "Binary", line: t.line, op, left, right: this.parseMul() };
    }
    return left;
  }
  private parseMul(): Expr {
    let left = this.parseUnary();
    while (
      this.at("TIMES") ||
      this.at("DIVIDE") ||
      this.at("SLASH") ||
      this.at("MOD")
    ) {
      const t = this.advance();
      const op =
        t.type === "TIMES"
          ? "×"
          : t.type === "DIVIDE"
            ? "÷"
            : t.type === "SLASH"
              ? "/"
              : "%";
      left = { kind: "Binary", line: t.line, op, left, right: this.parseUnary() };
    }
    return left;
  }
  private parseUnary(): Expr {
    if (this.at("MINUS")) {
      const t = this.advance();
      return { kind: "Unary", line: t.line, op: "-", operand: this.parseUnary() };
    }
    return this.parsePrimary();
  }
  private parsePrimary(): Expr {
    const tok = this.peek();
    switch (tok.type) {
      case "NUMBER":
        this.advance();
        return { kind: "Number", line: tok.line, value: Number(tok.value) };
      case "STRING":
        this.advance();
        return { kind: "String", line: tok.line, value: tok.value };
      case "LPAREN": {
        this.advance();
        const e = this.parseExpr();
        this.expect("RPAREN", "「)」");
        return e;
      }
      case "LBRACKET": {
        this.advance();
        const elements: Expr[] = [];
        if (!this.at("RBRACKET")) {
          elements.push(this.parseExpr());
          while (this.at("COMMA")) {
            this.advance();
            elements.push(this.parseExpr());
          }
        }
        this.expect("RBRACKET", "「]」");
        return { kind: "ArrayLit", line: tok.line, elements };
      }
      case "FUNC": {
        this.advance();
        this.expect("LPAREN", "「(」");
        const args: Expr[] = [];
        if (!this.at("RPAREN")) {
          args.push(this.parseExpr());
          while (this.at("COMMA")) {
            this.advance();
            args.push(this.parseExpr());
          }
        }
        this.expect("RPAREN", "「)」");
        return { kind: "Call", line: tok.line, name: tok.value, args };
      }
      case "IDENT": {
        this.advance();
        if (this.at("LBRACKET")) {
          const indices = this.parseIndices();
          return { kind: "ArrayRef", line: tok.line, name: tok.value, indices };
        }
        return { kind: "Var", line: tok.line, name: tok.value };
      }
      default:
        throw new ParseError(tok.line, "式が必要です");
    }
  }
}
