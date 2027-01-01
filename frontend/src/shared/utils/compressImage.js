/** Every menu item photo is saved at this size. */
export const MENU_PHOTO = { width: 800, height: 600 };

/**
 * Shrinks a chosen photo before upload, so large camera photos stay within server limits.
 * With `crop`, the middle of the photo is cut to exactly that shape and size.
 */
export function compressImage(file, { maxSide = 800, quality = 0.82, crop } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('That file is not a supported image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = crop ? crop.width : Math.round(img.width * scale);
        canvas.height = crop ? crop.height : Math.round(img.height * scale);
        // For a crop, scale until the photo covers the frame and keep the centre.
        const fill = crop ? Math.max(crop.width / img.width, crop.height / img.height) : scale;
        const width = img.width * fill;
        const height = img.height * fill;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
