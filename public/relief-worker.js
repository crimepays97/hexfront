// relief-worker.js - the height maps of relief.js, worked out beside the game: about 30 pictures of 512 x 512, each a few hundredths of a second.
import { N, heightFromNormals } from './relief-height.js';
self.onmessage = async ({ data: { urls } }) => {
  for (let i = 0; i < urls.length; i++) {
    const res = await fetch(urls[i]); if (!res.ok) throw new Error(urls[i] + ' ' + res.status);
    const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const g = new OffscreenCanvas(N, N).getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, N, N); bmp.close();
    const out = heightFromNormals(g.getImageData(0, 0, N, N).data, 0, new Uint8Array(N * N));
    self.postMessage({ i, out }, [out.buffer]);
  }
};
self.onunhandledrejection = (e) => { throw e.reason; }; // reaches onerror of the page
