// Schreibt die <link rel="modulepreload">-Liste in public/index.html: alle statisch importierten Module von
// tablet.js, start.js und game.js, damit der Browser sie parallel laedt statt Datei fuer Datei hinter dem Import-Baum her.
// Aufruf: node tools/gen-preload.mjs   (Test test/preload.test.ts prueft, dass die Liste aktuell ist)
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join, posix } from 'node:path';
const pub = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'public');
export function graph(entries) {
  const seen = new Set(), todo = [...entries];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    let src;
    try { src = readFileSync(join(pub, f), 'utf8'); } catch { continue; }
    const re = /(?:^|[;\s}])(?:import|export)\s*(?:[^'"();]*?\bfrom\s*|\s*)['"](\.{1,2}\/[\w./-]+\.js)['"]/g;
    let m;
    while ((m = re.exec(src))) todo.push(posix.normalize(posix.join(posix.dirname(f), m[1])));
  }
  return [...seen].sort();
}
export const ENTRIES = ['tablet.js', 'start.js', 'game.js'];
export function block() {
  return graph(ENTRIES).map((f) => `<link rel="modulepreload" href="/${f}">`).join('\n');
}
const A = '<!-- preload:begin -->', B = '<!-- preload:end -->';
export function apply(html) {
  const crlf = html.includes('\r\n');
  let s = html.replace(/\r\n/g, '\n');
  const i = s.indexOf(A), j = s.indexOf(B);
  if (i < 0 || j < i) throw new Error('Marker fehlen');
  s = s.slice(0, i + A.length) + '\n' + block() + '\n' + s.slice(j);
  return crlf ? s.replace(/\n/g, '\r\n') : s;
}
if (process.argv[1] && process.argv[1].endsWith('gen-preload.mjs')) {
  const p = join(pub, 'index.html');
  writeFileSync(p, apply(readFileSync(p, 'utf8')));
  console.log(graph(ENTRIES).length + ' Module vorgeladen');
}
