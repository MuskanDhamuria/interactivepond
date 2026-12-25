export interface ProcessedDuckSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/**
 * Loads /assets/duck-sprite.jpg, keys out its solid magenta (#FF00FF) studio
 * background with smooth anti-spill feathering, and crops tightly around the duck.
 */
export function loadProcessedDuckSprite(
  url = `${import.meta.env.BASE_URL}assets/duck-sprite.jpg`
): Promise<ProcessedDuckSprite> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = w;
      srcCanvas.height = h;
      const ctx = srcCanvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not initialize 2D context for duck sprite'));
        return;
      }

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          let r = data[i];
          let g = data[i + 1];
          let b = data[i + 2];

          // How strongly magenta the pixel is compared to green
          const magentaExcess = Math.min(r, b) - g;

          // Smooth alpha ramp: pure magenta -> 0, neutral white/lavender/orange -> 255
          let alpha = 255;
          if (magentaExcess > 72) {
            alpha = 0;
          } else if (magentaExcess > 16) {
            const t = (magentaExcess - 16) / (72 - 16);
            // Smoothstep falloff
            const smooth = t * t * (3 - 2 * t);
            alpha = Math.round(255 * (1 - smooth));
          }

          // Remove magenta color spill on edge/boundary pixels
          if (alpha > 0 && magentaExcess > 4) {
            const spill = Math.min(1, magentaExcess / 55);
            const neutral = Math.max(g, (r + g + b) / 3);
            r = Math.round(r * (1 - spill * 0.85) + neutral * (spill * 0.85));
            b = Math.round(b * (1 - spill * 0.85) + neutral * (spill * 0.85));
            g = Math.round(g * (1 - spill * 0.35) + neutral * (spill * 0.35));
          }

          data[i] = r;
          data[i + 1] = g;
          data[i + 2] = b;
          data[i + 3] = alpha;

          if (alpha > 12) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Crop with a small 6px padding
      const pad = 6;
      const cx = Math.max(0, minX - pad);
      const cy = Math.max(0, minY - pad);
      const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
      const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = cw;
      outCanvas.height = ch;
      const outCtx = outCanvas.getContext('2d');
      if (outCtx) {
        outCtx.drawImage(srcCanvas, cx, cy, cw, ch, 0, 0, cw, ch);
      }

      resolve({
        canvas: outCanvas,
        width: cw,
        height: ch,
      });
    };
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}
