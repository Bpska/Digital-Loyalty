/**
 * Converts a browser File or Blob (JPEG/PNG) into an optimized WebP File and/or Data URL
 * using HTML5 Canvas — reducing upload size by 40-75% with zero server CPU cost.
 */
export async function convertImageFileToWebp(file, options = {}) {
  const { quality = 0.84, maxDimension = 1920 } = options;
  if (!file || typeof document === 'undefined' || !file.type?.startsWith('image/')) {
    return file;
  }
  if (file.type === 'image/webp' && file.size <= 1_500_000) {
    return file;
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image for WebP conversion'));
      el.src = bitmapUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob || blob.type !== 'image/webp') {
      return file;
    }

    const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.webp`, {
      type: 'image/webp',
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function fileToWebpDataUrl(file, options = {}) {
  const webpFile = await convertImageFileToWebp(file, options);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read WebP image'));
    reader.readAsDataURL(webpFile);
  });
}
