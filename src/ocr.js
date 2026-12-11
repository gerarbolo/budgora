// Lecture des tickets de caisse dans le navigateur (Tesseract.js, langue française).
// Le moteur et la langue sont téléchargés au premier scan puis gardés en cache.
import { createWorker } from 'tesseract.js';
import { parseReceipt } from './receipt.js';

let workerPromise;
let progressListener = () => {};

function getWorker() {
  if (!workerPromise) {
    workerPromise = createWorker('fra', 1, {
      logger: (m) => {
        if (m.status === 'recognizing text') progressListener(m.progress);
      }
    }).catch((e) => {
      workerPromise = null;
      throw e;
    });
  }
  return workerPromise;
}

/** Réduit la photo pour le stockage (JPEG, 1600 px max). */
export async function compressImage(file, maxSide = 1600, quality = 0.8) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

/** Version en niveaux de gris contrastée, plus lisible pour l'OCR. */
async function prepareForOcr(blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const v = Math.max(0, Math.min(255, (g - 128) * 1.5 + 140));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export async function readReceipt(blob, onProgress = () => {}) {
  progressListener = onProgress;
  const worker = await getWorker();
  const canvas = await prepareForOcr(blob);
  const { data } = await worker.recognize(canvas);
  return { text: data.text, ...parseReceipt(data.text) };
}
