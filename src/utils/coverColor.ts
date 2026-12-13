import sharp from "sharp";

const DEFAULT_ACCENT = "#38bdf8"; // tailwind sky-400
const colorCache = new Map<string, Promise<string>>();

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) return [0, 0, l];

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rn = 0;
  let gn = 0;
  let bn = 0;

  if (h < 60) [rn, gn, bn] = [c, x, 0];
  else if (h < 120) [rn, gn, bn] = [x, c, 0];
  else if (h < 180) [rn, gn, bn] = [0, c, x];
  else if (h < 240) [rn, gn, bn] = [0, x, c];
  else if (h < 300) [rn, gn, bn] = [x, 0, c];
  else [rn, gn, bn] = [c, 0, x];

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");

  return `#${toHex(rn)}${toHex(gn)}${toHex(bn)}`;
}

async function computeCoverAccent(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "PaiJi/jipai-moe (https://jipai.moe)",
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return DEFAULT_ACCENT;

    const arrayBuf = await res.arrayBuffer();
    const { data, info } = await sharp(Buffer.from(arrayBuf))
      .resize(24, 24, { fit: "inside" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const channels = info.channels;
    const bins = Array.from({ length: 24 }, () => ({
      weight: 0,
      sinH: 0,
      cosH: 0,
      sSum: 0,
      lSum: 0,
    }));

    for (let i = 0; i < data.length; i += channels) {
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      if (s < 0.16 || l < 0.1 || l > 0.92) continue;

      const binIdx = Math.floor(((h % 360) + 360) % 360 / 15) % 24;
      // 偏好高饱和、适中亮度的主视觉色
      const lightnessWeight = 1 - Math.abs(l - 0.52) * 1.4;
      const weight = s * s * Math.max(0.15, lightnessWeight);
      const rad = (h * Math.PI) / 180;

      const bin = bins[binIdx];
      bin.weight += weight;
      bin.sinH += Math.sin(rad) * weight;
      bin.cosH += Math.cos(rad) * weight;
      bin.sSum += s * weight;
      bin.lSum += l * weight;
    }

    let best = bins[0];
    for (const bin of bins) {
      if (bin.weight > best.weight) best = bin;
    }

    if (best.weight <= 0) return DEFAULT_ACCENT;

    const avgH =
      ((Math.atan2(best.sinH, best.cosH) * 180) / Math.PI + 360) % 360;
    const avgS = best.sSum / best.weight;
    const avgL = best.lSum / best.weight;

    // 约束在深色底（slate-950）上清晰醒目的饱和度与亮度区间
    const finalS = Math.min(0.9, Math.max(0.58, avgS));
    const finalL = Math.min(0.7, Math.max(0.56, avgL));
    return hslToHex(avgH, finalS, finalL);
  } catch {
    return DEFAULT_ACCENT;
  }
}

export function extractCoverAccent(url?: string): Promise<string> {
  if (!url) return Promise.resolve(DEFAULT_ACCENT);
  const existing = colorCache.get(url);
  if (existing) return existing;
  const promise = computeCoverAccent(url);
  colorCache.set(url, promise);
  return promise;
}

export async function extractCoverAccents(
  urls: (string | undefined)[],
  concurrency = 6
): Promise<string[]> {
  const results = new Array<string>(urls.length).fill(DEFAULT_ACCENT);
  let cursor = 0;

  async function worker() {
    while (cursor < urls.length) {
      const idx = cursor++;
      results[idx] = await extractCoverAccent(urls[idx]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, urls.length) }, () => worker())
  );
  return results;
}
