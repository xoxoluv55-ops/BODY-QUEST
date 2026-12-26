/* 게임 HTML 안에 글자로 박혀 있는 그림(data:image/...;base64)을 별도 파일로 빼냅니다.
   그림 내용은 바꾸지 않습니다. 같은 그림은 파일 하나로 합칩니다.
   사용법: node tools/extract-art.mjs bodyquest/games/digestive.html
   → 그림은 bodyquest/games/art/digestive/ 에 저장되고 HTML 은 그 주소를 쓰도록 바뀝니다.
   게임을 새로 만들어 한 파일로 올렸을 때 다시 실행하면 됩니다. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const MIN = 4096; // 이보다 작은 그림(글자 수)은 그대로 둡니다. 파일을 나누면 오히려 느려집니다.
const file = process.argv[2];
if (!file) { console.error('사용법: node tools/extract-art.mjs <게임.html>'); process.exit(1); }

const name = path.basename(file, '.html');
const dir = path.join(path.dirname(file), 'art', name);
const html = fs.readFileSync(file, 'utf8');
const EXT = { jpeg: 'jpg', png: 'png', webp: 'webp', gif: 'gif' };
const files = new Map();
let count = 0;

const out = html.replace(/data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/]+={0,2})/g, (all, type, b64) => {
  if (b64.length < MIN) return all;
  const buf = Buffer.from(b64, 'base64');
  const id = createHash('sha256').update(buf).digest('hex').slice(0, 12) + '.' + EXT[type];
  files.set(id, buf);
  count++;
  return `art/${name}/${id}`;
});

if (!count) { console.log('빼낼 그림이 없습니다.'); process.exit(0); }
fs.mkdirSync(dir, { recursive: true });
for (const [id, buf] of files) fs.writeFileSync(path.join(dir, id), buf);
fs.writeFileSync(file, out);
console.log(`${name}: 그림 ${count}곳 → 파일 ${files.size}개, HTML ${(html.length / 1e6).toFixed(1)}MB → ${(out.length / 1e6).toFixed(1)}MB`);
