export interface DerivedThemeColors {
  accent: string;
  hover: string;
  soft: string;
  border: string;
  palette: string[];
}

function clamp(v: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => clamp(x).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [234, 88, 12];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixWithWhite(rgb: [number, number, number], amount: number): string {
  return rgbToHex(
    rgb[0] + (255 - rgb[0]) * amount,
    rgb[1] + (255 - rgb[1]) * amount,
    rgb[2] + (255 - rgb[2]) * amount
  );
}

function darken(rgb: [number, number, number], amount: number): string {
  return rgbToHex(rgb[0] * (1 - amount), rgb[1] * (1 - amount), rgb[2] * (1 - amount));
}

function getSaturation(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === 0) return 0;
  return (max - min) / max;
}

function getLuminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function deriveThemeFromHex(hex: string, palette: string[] = []): DerivedThemeColors {
  const validHex = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.toUpperCase() : '#EA580C';
  const rgb = hexToRgb(validHex);
  const lum = getLuminance(rgb[0], rgb[1], rgb[2]);
  // Ensure readable accent for white button text
  const adjusted: [number, number, number] = lum > 0.62 ? [rgb[0] * 0.72, rgb[1] * 0.72, rgb[2] * 0.72] : rgb;
  const accent = rgbToHex(adjusted[0], adjusted[1], adjusted[2]);

  return {
    accent,
    hover: darken(adjusted, 0.18),
    soft: mixWithWhite(adjusted, 0.92),
    border: mixWithWhite(adjusted, 0.65),
    palette: palette.length > 0 ? palette : [accent],
  };
}

export function applyAccentCssVars(accent: string, hover: string, soft: string, border: string): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--brand-accent', accent);
  root.style.setProperty('--brand-accent-hover', hover);
  root.style.setProperty('--brand-accent-soft', soft);
  root.style.setProperty('--brand-accent-border', border);
}

export async function extractColorsFromImageDataUrl(dataUrl: string): Promise<DerivedThemeColors> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(deriveThemeFromHex('#EA580C'));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Quantize colors into buckets
        const buckets = new Map<string, { r: number; g: number; b: number; count: number; score: number }>();

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = getLuminance(r, g, b);
          // Skip near-white and near-black pixels when extracting brand accent
          if (lum > 0.92 || lum < 0.08) continue;

          const qr = Math.round(r / 24) * 24;
          const qg = Math.round(g / 24) * 24;
          const qb = Math.round(b / 24) * 24;
          const key = `${qr},${qg},${qb}`;
          const sat = getSaturation(r, g, b);
          const weight = 0.25 + sat * 2.2;

          const existing = buckets.get(key);
          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count += 1;
            existing.score += weight;
          } else {
            buckets.set(key, { r, g, b, count: 1, score: weight });
          }
        }

        const sorted = Array.from(buckets.values()).sort((a, b) => b.score - a.score);
        if (sorted.length === 0) {
          resolve(deriveThemeFromHex('#EA580C'));
          return;
        }

        const palette: string[] = [];
        for (const entry of sorted) {
          const hex = rgbToHex(entry.r / entry.count, entry.g / entry.count, entry.b / entry.count);
          if (!palette.includes(hex)) {
            palette.push(hex);
          }
          if (palette.length >= 5) break;
        }

        resolve(deriveThemeFromHex(palette[0], palette));
      } catch {
        resolve(deriveThemeFromHex('#EA580C'));
      }
    };

    img.onerror = () => {
      resolve(deriveThemeFromHex('#EA580C'));
    };

    img.src = dataUrl;
  });
}
