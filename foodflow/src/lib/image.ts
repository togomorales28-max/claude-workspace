/**
 * Prepara una foto antes de subirla: la reduce (lado mayor ≤ maxSize) y la
 * convierte a WebP. Una foto de celular de 4 MB queda en ~150 KB.
 */
export async function prepareImage(file: File, maxSize = 1200, quality = 0.85): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error('No se pudo leer la imagen. Prueba con JPG o PNG.');
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', quality));
  if (!blob) throw new Error('No se pudo procesar la imagen.');
  return blob;
}
