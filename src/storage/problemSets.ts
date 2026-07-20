// 外部ファイル（問題集 JSON）の読み込み・検証と、読み込んだ問題集の localStorage 永続化。
// 読み込んだ問題集は「1問題集＝1カタログ」で保持し、学習コースや他の問題集と混ざらないようにする。
import type { Catalog, ProblemSet, Sample } from "../samples";

const KEY = "coding-sim/imported-catalogs";
const LEGACY_KEY = "coding-sim/imported-problems"; // 旧: 問題を平坦な配列で保存していた

// JSON 文字列を ProblemSet として検証しつつ解釈する。不正なら分かりやすいエラーを投げる。
export function parseProblemSet(text: string): ProblemSet {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("JSON として読み取れませんでした（ファイル形式を確認してください）");
  }
  if (typeof data !== "object" || data === null) {
    throw new Error("問題集の形式ではありません");
  }
  const obj = data as Record<string, unknown>;
  if (obj.format !== "coding-sim-problemset") {
    throw new Error('形式が違います（"format": "coding-sim-problemset" が必要）');
  }
  if (!Array.isArray(obj.problems) || obj.problems.length === 0) {
    throw new Error("problems（問題の配列）が空です");
  }
  const problems = obj.problems.map((p, i) => validateProblem(p, i));
  return {
    format: "coding-sim-problemset",
    version: 1,
    title: typeof obj.title === "string" ? obj.title : "読み込んだ問題集",
    problems,
  };
}

function validateProblem(p: unknown, i: number): Sample {
  if (typeof p !== "object" || p === null) {
    throw new Error(`${i + 1}問目の形式が不正です`);
  }
  const o = p as Record<string, unknown>;
  const need = (k: string) => {
    if (typeof o[k] !== "string" || !o[k]) {
      throw new Error(`${i + 1}問目に「${k}」がありません`);
    }
    return o[k] as string;
  };
  const base = o.arrayBase === 1 ? 1 : o.arrayBase === 0 ? 0 : undefined;
  return {
    id: need("id"),
    category: need("category"),
    title: need("title"),
    description: typeof o.description === "string" ? o.description : "",
    source: need("source"),
    ...(base !== undefined ? { arrayBase: base } : {}),
    ...(typeof o.leadText === "string" ? { leadText: o.leadText } : {}),
    ...(typeof o.answer === "string" ? { answer: o.answer } : {}),
    ...(typeof o.note === "string" ? { note: o.note } : {}),
    ...(Array.isArray(o.blanks) ? { blanks: o.blanks as Sample["blanks"] } : {}),
  };
}

// 読み込んだ問題集カタログを取得する（旧形式が残っていれば1カタログへ移行）。
export function getImportedCatalogs(): Catalog[] {
  let catalogs: Catalog[] = [];
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) catalogs = JSON.parse(raw) as Catalog[];
  } catch {
    catalogs = [];
  }
  // 旧形式（平坦な Sample[]）が残っていれば1つのカタログに畳んで移行する
  try {
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const samples = JSON.parse(legacy) as Sample[];
      if (Array.isArray(samples) && samples.length > 0) {
        catalogs = upsertCatalog(catalogs, {
          id: "imported-legacy",
          kind: "problemset",
          title: "読み込んだ問題",
          builtin: false,
          samples,
        });
        localStorage.setItem(KEY, JSON.stringify(catalogs));
      }
      localStorage.removeItem(LEGACY_KEY);
    }
  } catch {
    /* 移行に失敗しても致命的ではないので無視 */
  }
  return catalogs;
}

// 問題集を ProblemSet から一意なIDのカタログにする。
function catalogFromSet(set: ProblemSet): Catalog {
  // タイトルから安定したIDを作る（同じ問題集を読み直したら置き換わるように）
  const slug = set.title.replace(/\s+/g, "-").slice(0, 40);
  return {
    id: `set:${slug}`,
    kind: "problemset",
    title: set.title,
    builtin: false,
    samples: set.problems,
  };
}

function upsertCatalog(list: Catalog[], cat: Catalog): Catalog[] {
  const rest = list.filter((c) => c.id !== cat.id);
  return [...rest, cat];
}

// 読み込んだ問題集を1カタログとして追記保存する（同一IDは置き換え）。保存後の全カタログを返す。
export function addImportedSet(set: ProblemSet): { catalogs: Catalog[]; added: Catalog } {
  const added = catalogFromSet(set);
  const catalogs = upsertCatalog(getImportedCatalogs(), added);
  localStorage.setItem(KEY, JSON.stringify(catalogs));
  return { catalogs, added };
}

// 読み込んだ問題集を1つ削除する。
export function removeImportedCatalog(id: string): Catalog[] {
  const catalogs = getImportedCatalogs().filter((c) => c.id !== id);
  localStorage.setItem(KEY, JSON.stringify(catalogs));
  return catalogs;
}
