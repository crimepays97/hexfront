// A fingerprint of everything the camouflage picture is made of, read from the source (test/camo-baked.test.ts compares it with the baked one).
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
export function camoSource(root = new URL('../public/', import.meta.url)) {
  const lf = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r/g, '');
  const parts = [];
  for (const f of readdirSync(root).filter((f) => /^model-.*\.js$/.test(f)).sort()) for (const m of lf(f).matchAll(/\bpattern\([^()]*\)/g)) parts.push(f + ':' + m[0]);
  const tf = lf('model-tf.js'), a = tf.indexOf('const SPAN'), b = tf.indexOf('// Computing the atlas'), c = tf.indexOf('export function paintAtlas'), d = tf.indexOf('export const CAMO_SIZE');
  parts.push(tf.slice(a, b), tf.slice(c, d));
  return createHash('sha1').update(parts.join('\n')).digest('hex').slice(0, 16);
}
