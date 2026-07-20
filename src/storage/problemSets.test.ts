import { it, expect } from "vitest";
import courseData from "../samples/course.json";
import { parseProblemSet } from "./problemSets";
import { compile } from "../engine";
import {
  answerSource,
  isInteractiveBlanks,
  resolveBlanks,
  type Sample,
} from "../samples";

// course.json は配布用 presets/情報I-特別講座.json と同一内容（scripts/gen-course.mjs が両方を生成）
it("講座の問題集を読み込め、全問（穴埋めは正解版）が実行できる", () => {
  const set = parseProblemSet(JSON.stringify(courseData));
  expect(set.problems.length).toBe(21);
  for (const p of set.problems) {
    expect(compile(answerSource(p), p.arrayBase ?? 0).error).toBeUndefined();
  }
});

it("形式が違うJSONは分かりやすいエラーになる", () => {
  expect(() => parseProblemSet('{"foo":1}')).toThrow(/format/);
  expect(() => parseProblemSet("これはJSONではない")).toThrow(/JSON/);
});

// ===== 穴埋め（マーカー）ヘルパー =====
const q5 = (parseProblemSet(JSON.stringify(courseData)).problems.find(
  (p) => p.id === "koza-q5",
) ?? null) as Sample;

it("マーカー入りの穴埋めは interactive と判定される", () => {
  expect(q5).not.toBeNull();
  expect(isInteractiveBlanks(q5)).toBe(true);
  // マーカーの無い通常プリセットは false
  expect(
    isInteractiveBlanks({ id: "x", category: "c", title: "t", description: "", source: "x = 1" }),
  ).toBe(false);
});

it("未選択の空欄はマーカーのまま残り、選ぶと挿入される", () => {
  const partial = resolveBlanks(q5.source, q5.blanks!, [1, null]);
  expect(partial).toContain("goukeiten = goukeiten + Tokuten[kamoku]"); // 空欄1は挿入済み
  expect(partial).toContain("【2】"); // 空欄2は未選択のまま
});

it("answerSource は正解を全部埋めて実行できるコードになる", () => {
  const src = answerSource(q5);
  expect(src).not.toContain("【");
  const { frames, error } = compile(src, q5.arrayBase ?? 0);
  expect(error).toBeUndefined();
  // 合計240 / 平均80 が出力される
  const out = frames[frames.length - 1].output;
  expect(out.join(" ")).toContain("240");
  expect(out.join(" ")).toContain("80");
});
