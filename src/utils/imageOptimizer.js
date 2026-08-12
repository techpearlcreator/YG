/**
 * Fast Asset Loading Helper: Client-Side Image Compression & WebP Converter
 * Automatically resizes & compresses large image files (several MBs) into lightweight WebP data URLs on-the-fly.
 */
export async function optimizeImageFile(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const originalSizeBytes = file.size;
    const originalSizeMB = (originalSizeBytes / (1024 * 1024)).toFixed(2);
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to WebP data URL with 82% quality compression
        let webpDataUrl = canvas.toDataURL('image/webp', quality);
        
        // Fallback to JPEG if WebP is not supported
        if (!webpDataUrl.startsWith('data:image/webp')) {
          webpDataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        // Calculate compressed byte size
        const base64Str = webpDataUrl.split(',')[1] || '';
        const compressedSizeBytes = Math.round((base64Str.length * 3) / 4);
        const compressedSizeKB = (compressedSizeBytes / 1024).toFixed(1);
        const reductionPct = Math.round((1 - (compressedSizeBytes / originalSizeBytes)) * 100);

        resolve({
          dataUrl: webpDataUrl,
          originalSizeMB,
          compressedSizeKB,
          reductionPct: Math.max(0, reductionPct),
          dimensions: `${width}x${height}`
        });
      };
      img.onerror = (err) => reject(err);
      img.src = e.target.result;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
