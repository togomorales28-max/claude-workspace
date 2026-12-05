import { ApiError } from './api/shared';

const ACCEPTED = /^image\/(jpeg|jpg|png|webp|avif|heic|heif|gif)$/i;

/** Valida que el archivo sea una foto (las de celular pueden pesar hasta 25 MB: se comprimen). */
export function checkImageFile(file) {
  if (!file) return 'Elige una foto.';
  const looksImage = ACCEPTED.test(file.type) || (!file.type && /\.(jpe?g|png|webp|heic|heif|avif)$/i.test(file.name));
  if (!looksImage) return 'Elige una foto (JPG, PNG, WEBP o HEIC).';
  if (file.size > 25 * 1024 * 1024) return 'La foto es demasiado grande (máximo 25 MB).';
  return null;
}

function decode(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new ApiError('IMAGE', 'No pudimos leer esa foto. Prueba con otra o tómala de nuevo.'));
    };
    img.src = url;
  });
}

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Reduce la foto a máx. `max` px por lado y la recomprime (WEBP, o JPEG si el navegador no
 * sabe generar WEBP). Una foto de celular de 6 MB queda en ~150 KB: carga rápido en el catálogo.
 */
export async function compressImage(file, { max = 1200, quality = 0.82 } = {}) {
  const { img, url } = await decode(file);
  try {
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; // PNG con transparencia → fondo blanco
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let blob = await toBlob(canvas, 'image/webp', quality);
    let ext = 'webp';
    if (!blob || blob.type !== 'image/webp') {
      blob = await toBlob(canvas, 'image/jpeg', quality);
      ext = 'jpg';
    }
    if (!blob) throw new ApiError('IMAGE', 'No pudimos procesar la foto.');
    return new File([blob], `foto.${ext}`, { type: blob.type });
  } finally {
    URL.revokeObjectURL(url);
  }
}
