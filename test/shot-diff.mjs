import sharp from 'sharp';
const [a, b, ...names] = process.argv.slice(2);
for (const n of names) { const A = await sharp(`${a}/${n}.png`).removeAlpha().raw().toBuffer(), B = await sharp(`${b}/${n}.png`).removeAlpha().raw().toBuffer(); let c = 0, mx = 0;
  for (let i = 0; i < A.length; i += 3) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); if (d > 24) c++; if (d > mx) mx = d; }
  console.log(n.padEnd(10), 'changed', (100 * c / (A.length / 3)).toFixed(3) + ' %', 'max', mx); }
