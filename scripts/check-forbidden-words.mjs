// 公開してはいけない語（自治体名・地名など）がリポジトリに入っていないか調べる
// 語のリストは、ローカルでは .forbidden-words.txt、GitHub Actions ではシークレット FORBIDDEN_WORDS から読む
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

function loadWords() {
  let text = process.env.FORBIDDEN_WORDS || '';
  if (!text && existsSync('.forbidden-words.txt')) text = readFileSync('.forbidden-words.txt', 'utf8');
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('#'));
}

const words = loadWords();
if (words.length === 0) {
  // CI でリストが無いまま「問題なし」にならないよう、失敗にする
  if (process.env.CI) {
    console.error('禁止語リストがありません（シークレット FORBIDDEN_WORDS を設定してください）');
    process.exit(1);
  }
  console.warn('禁止語リストが無いので、チェックを省略しました');
  process.exit(0);
}

// git で管理しているファイルだけを調べる
const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean);
let found = 0;
for (const file of files) {
  let content;
  try { content = readFileSync(file, 'utf8'); } catch { continue; }
  for (const w of words) {
    if (content.includes(w) || file.includes(w)) {
      console.error(`禁止語が見つかりました: ${file}（語の中身は表示しません）`);
      found++;
      break;
    }
  }
}
if (found) process.exit(1);
console.log(`禁止語チェック OK（${files.length} ファイル）`);
