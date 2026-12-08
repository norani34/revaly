/**
 * Client-side image checks (Detailed Design §6 "verify file content rather than
 * trusting filename extensions"): type allow-list, size limit, and a real decode.
 * Images are downscaled for previews / preview-mode storage only.
 */
export const MAX_BYTES = 8 * 1024 * 1024;
export const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTOS = 8;

export type ImageError = 'invalid' | 'tooBig';

export async function processImage(file: File, maxSide = 1100): Promise<string> {
  if (!ACCEPT.includes(file.type)) throw 'invalid' as ImageError;
  if (file.size > MAX_BYTES) throw 'tooBig' as ImageError;
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw 'invalid' as ImageError;
  }
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}
