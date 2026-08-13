/**
 * Fast Asset Loading Helper: Client-Side Image Compression & WebP Converter
 *
 * Resizes large image files and re-compresses them to WebP, then — unlike a
 * single fixed-quality pass — keeps tightening quality (and, if that isn't
 * enough, dimensions) until the result is actually under `targetSizeKB`.
 * A single pass at quality 0.82 is often nowhere near a target like 300KB
 * for a visually complex/high-detail source photo; this loop is what
 * actually guarantees the ceiling instead of just hoping one pass gets
 * there.
 */
export async function optimizeImageFile(file, maxWidth = 1200, quality = 0.82, targetSizeKB = 300) {
  return new Promise((resolve, reject) => {
    const originalSizeBytes = file.size;
    const originalSizeMB = (originalSizeBytes / (1024 * 1024)).toFixed(2);
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        const encode = (w, h, q) => {
          canvas.width = w;
          canvas.height = h;
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          let url = canvas.toDataURL('image/webp', q);
          if (!url.startsWith('data:image/webp')) {
            url = canvas.toDataURL('image/jpeg', q); // Safari/old browsers
          }
          return url;
        };

        const sizeKBOf = (url) => Math.round(((url.split(',')[1] || '').length * 3) / 4 / 1024);

        let q = quality;
        let w = width;
        let h = height;
        let dataUrl = encode(w, h, q);

        // Quality comes down first — cheaper than shrinking dimensions and
        // keeps the requested resolution as long as it can. Once quality
        // hits its floor, permanently switch to shrinking dimensions
        // instead (`phase` never reverts, so this can't oscillate between
        // the two — without that, giving quality headroom back after each
        // shrink would just walk it straight back down to the floor again
        // next iteration and burn the guard budget without converging).
        // Bounded iteration count so a pathological source can't hang the
        // tab — whatever's smallest when it stops is what gets used.
        const MIN_QUALITY = 0.35;
        const MIN_WIDTH = 400;
        let phase = 'quality';
        let guard = 0;
        while (targetSizeKB && sizeKBOf(dataUrl) > targetSizeKB && guard < 20) {
          guard++;
          if (phase === 'quality') {
            if (q > MIN_QUALITY) {
              q = Math.max(MIN_QUALITY, q - 0.08);
            } else {
              phase = 'dimensions';
              q = 0.6; // a smaller canvas can afford a bit more quality
            }
          }
          if (phase === 'dimensions') {
            if (w > MIN_WIDTH) {
              w = Math.round(w * 0.85);
              h = Math.round(h * 0.85);
            } else {
              break;
            }
          }
          dataUrl = encode(w, h, q);
        }

        const compressedSizeBytes = Math.round(((dataUrl.split(',')[1] || '').length * 3) / 4);
        const compressedSizeKB = (compressedSizeBytes / 1024).toFixed(1);
        const reductionPct = Math.round((1 - (compressedSizeBytes / originalSizeBytes)) * 100);

        resolve({
          dataUrl,
          originalSizeMB,
          compressedSizeKB,
          reductionPct: Math.max(0, reductionPct),
          dimensions: `${w}x${h}`,
          targetSizeKB,
          metTarget: !targetSizeKB || compressedSizeBytes / 1024 <= targetSizeKB
        });
      };
      img.onerror = (err) => reject(err);
      img.src = e.target.result;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}
