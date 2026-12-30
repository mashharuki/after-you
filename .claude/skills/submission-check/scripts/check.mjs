// 提出物のうち、機械で分かることだけを確かめる。足りないものがあれば終了コード 1
import { existsSync, readFileSync } from 'node:fs';

const appUrl = process.argv[2]?.replace(/\/$/, '');
const read = (path) => (existsSync(path) ? readFileSync(path, 'utf8') : '');
const TAGS = [
  'workplace-efficiency',
  'daily-life-enhancement',
  'commercial-potential',
  'social-good',
  'personal-expression',
];

const article = read('docs/article.md');
const words = article.replace(/```[\s\S]*?```|https?:\/\/\S+/g, ' ').match(/[A-Za-z][A-Za-z'’-]*/g)?.length ?? 0;
const tags = TAGS.filter((tag) => article.includes(`#${tag}`));

const opens = async (path) => {
  if (!appUrl) return false;
  const res = await fetch(appUrl + path, { signal: AbortSignal.timeout(20_000) }).catch(() => null);
  return Boolean(res?.ok) && (await res.text()).includes('After You');
};

const checks = [
  ['締切の前', Date.now() < Date.parse('2027-01-16T16:59:00+09:00')],
  ['README がある', read('README.md').length > 0],
  ['MIT ライセンスがある', read('LICENSE').includes('MIT License')],
  ['/ja がログインなしで開く', await opens('/ja')],
  ['/en がログインなしで開く', await opens('/en')],
  [`記事が英語で500語以上（いま ${words} 語）`, words >= 500],
  [`記事のカテゴリのタグが1つ（いま ${tags.length} つ）`, tags.length === 1],
  ['記事にアプリのリンクがある', Boolean(appUrl) && article.includes(appUrl)],
  ['記事にリポジトリのリンクがある', article.includes('github.com/mashharuki/after-you')],
  ['記事に動画のリンクがある', /https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//.test(article)],
];

for (const [name, ok] of checks) console.log(`${ok ? 'OK  ' : '不足'} ${name}`);
process.exitCode = checks.every(([, ok]) => ok) ? 0 : 1;
