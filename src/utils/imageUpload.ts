/**
 * Compresses a user-selected image file from the local computer into a crisp,
 * compact JPEG data URL suitable for fast rendering and Firestore storage.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 640,
  maxHeight = 480,
  quality = 0.76
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP, or GIF).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image is too large. Please pick an image under 15 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image.'));
      el.src = objectUrl;
    });

    let { width, height } = img;
    const ratio = Math.min(1, maxWidth / width, maxHeight / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable.');
    }

    // Fill clean white background for transparent PNGs before JPEG encoding
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
