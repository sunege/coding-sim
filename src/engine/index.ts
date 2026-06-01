// エンジンのファサード。ソース文字列 → ExecutionFrame[] を一括変換する。
// 例外は行番号付きエラーへ正規化して CompileResult.error に載せる。
import { CompileResult } from "../types";
import { tokenize, TokenizeError } from "./tokenizer";
import { parse, ParseError } from "./parser";
import { interpret, RuntimeError } from "./interpreter";

export function compile(source: string, arrayBase: 0 | 1 = 0): CompileResult {
  try {
    const tokens = tokenize(source);
    const ast = parse(tokens);
    const frames = interpret(ast, arrayBase);
    return { frames };
  } catch (e) {
    if (
      e instanceof TokenizeError ||
      e instanceof ParseError ||
      e instanceof RuntimeError
    ) {
      return { frames: [], error: { line: e.line, message: e.message } };
    }
    return {
      frames: [],
      error: { line: 0, message: e instanceof Error ? e.message : String(e) },
    };
  }
}

export { tokenize, parse, interpret };
