// 作成したコードをブラウザの localStorage に名前付きで保存・読み込みする。
const KEY = "coding-sim/saves";

export function getSaves(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveCode(name: string, source: string): void {
  const saves = getSaves();
  saves[name] = source;
  localStorage.setItem(KEY, JSON.stringify(saves));
}

export function deleteSave(name: string): void {
  const saves = getSaves();
  delete saves[name];
  localStorage.setItem(KEY, JSON.stringify(saves));
}

export function listSaveNames(): string[] {
  return Object.keys(getSaves()).sort();
}
