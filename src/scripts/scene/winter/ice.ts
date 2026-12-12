import type { TimeTheme } from "../settings";

export const iceColors = {
  day: { base: "#bee2f6", frost: "#d7f1fc", gleam: "#f7fdff", rim: "#92c6e4", crack: "#538ab8" },
  sunset: { base: "#c9cee6", frost: "#e5dfee", gleam: "#fff4e4", rim: "#adaecf", crack: "#70779e" },
  night: { base: "#406487", frost: "#50799d", gleam: "#91bddd", rim: "#355677", crack: "#203c60" },
};

interface Impact {
  lane: number;
  ny: number;
  birth: number;
  seed: number;
}

const OPEN_TIME = 12;
const FREEZE_TIME = 4;

function pixelLine(path: Path2D, x: number, y: number, endX: number, endY: number) {
  const dx = endX - x, dy = endY - y;
  const steps = Math.max(1, Math.abs(dx), Math.abs(dy));
  for (let i = 0; i <= steps; i++) {
    path.rect(x + Math.round(dx * i / steps), y + Math.round(dy * i / steps), 1, 1);
  }
}

export function createIce(hash: (n: number) => number) {
  const texture = document.createElement("canvas");
  const paint = texture.getContext("2d")!;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const impacts: Impact[] = [];
  let p = iceColors.day;
  let river = new Path2D();
  let holes = new Path2D();
  let shards = new Path2D();
  let cracks = new Path2D();
  let stableUntil = 0;
  let rows: { center: number; half: number }[] = [];

  // 与动态画布共用河道局部坐标。只在尺寸或光照变化时重新生成冰纹。
  function rebuild(theme: TimeTheme, width: number, banks: typeof rows) {
    p = iceColors[theme];
    rows = banks;
    texture.width = width;
    texture.height = rows.length;
    river = new Path2D();
    rows.forEach(({ center, half }, y) => {
      const left = center - half;
      river.rect(left, y, half * 2, 1);
      paint.fillStyle = p.rim;
      paint.fillRect(left, y, half * 2, 1);
      paint.fillStyle = p.frost;
      paint.fillRect(left + 1, y, half * 2 - 2, 1);
      const edge = 3 + Math.round(Math.sin(y * 0.28) + hash(Math.floor(y / 3)));
      paint.fillStyle = p.base;
      paint.fillRect(left + edge, y, half * 2 - edge - 3, 1);
    });

    paint.save();
    paint.clip(river);
    for (let y = 4; y < rows.length; y += 6 + Math.floor(hash(y) * 12)) {
      const { center, half } = rows[y];
      const x = center + Math.round((hash(y + 13) - 0.5) * half * 1.4);
      const length = 2 + Math.floor(hash(y + 7) * 10);
      for (let i = 0; i < length; i++) {
        const dx = x + Math.floor(length * 0.8) - Math.floor(i * 1.5);
        paint.fillStyle = p.frost;
        paint.fillRect(dx, y + i, 2 + (length % 4), 1);
        if (length > 6 && i > 1 && i < length - 2) {
          paint.fillStyle = p.gleam;
          paint.fillRect(dx - 3, y + i, 2, 1);
        }
      }
    }
    // 冰下的气泡与零星高光。
    for (let y = 7; y < rows.length; y += 12 + Math.floor(hash(y + 42) * 15)) {
      const { center, half } = rows[y];
      const x = center + Math.round((hash(y + 65) - 0.5) * half * 1.6);
      paint.fillStyle = p.gleam;
      if (hash(y) < 0.35) {
        paint.fillRect(x - 1, y, 3, 1);
        paint.fillRect(x, y - 1, 1, 3);
      } else {
        paint.fillRect(x, y, 1, 1);
        paint.fillRect(x + 2, y - 1, 1, 1);
      }
    }
    paint.restore();
    stableUntil = 0;
  }

  function hit(x: number, y: number, time: number) {
    if (!paint.isPointInPath(river, x + 0.5, y + 0.5)) return "bank";
    if (paint.isPointInPath(holes, x + 0.5, y + 0.5)) return "water";
    const { center, half } = rows[y];
    impacts.push({
      lane: (x + 0.5 - center) / half,
      ny: (y + 0.5) / rows.length,
      birth: time,
      seed: x * 103 + y * 17,
    });
    stableUntil = 0;
    return "ice";
  }

  function updateMask(time: number) {
    // 碎冰落定后，直到下一次敲击或开始回冻，只需重绘洞里的水。
    if (time < stableUntil) return;
    stableUntil = Infinity;
    holes = new Path2D();
    shards = new Path2D();
    cracks = new Path2D();
    for (let i = impacts.length - 1; i >= 0; i--) {
      const { lane, ny, birth, seed } = impacts[i];
      const age = time - birth;
      if (age >= OPEN_TIME + FREEZE_TIME) {
        impacts.splice(i, 1);
        continue;
      }
      const y = Math.floor(ny * rows.length);
      const { center, half } = rows[y];
      const x = Math.floor(center + lane * half);
      const t = reduceMotion.matches ? Math.max(1, age) : age;
      const remaining = Math.min(1, (OPEN_TIME + FREEZE_TIME - age) / FREEZE_TIME);
      const radius = 7 + Math.floor(hash(seed) * 3);

      stableUntil = Math.min(stableUntil, t < 0.6 ? time : birth + OPEN_TIME);

      // 裂纹从落点向外延伸。每步沿主轴前进一格，转折处也保持像素相连。
      for (let j = 0; j < 7; j++) {
        const n = seed + j * 19;
        const a = (j + hash(n) * 0.65) * Math.PI * 2 / 7;
        const dx = Math.cos(a), dy = Math.sin(a);
        const length = (radius + 3 + hash(n + 1) * 5) * remaining;
        const reach = Math.min(length, 3 + t * 125);
        const bend = j % 2 ? 1 : -1;
        const jointX = x + Math.round(dx * radius - dy * bend);
        const jointY = y + Math.round(dy * radius + dx * bend);
        if (reach < radius) {
          pixelLine(cracks, x, y, x + Math.round(dx * reach), y + Math.round(dy * reach));
        } else {
          pixelLine(cracks, x, y, jointX, jointY);
          pixelLine(cracks, jointX, jointY, x + Math.round(dx * reach), y + Math.round(dy * reach));
        }
        const flight = t - 0.08;
        const lift = 32 + hash(n + 2) * 22;
        const z = flight * (lift - 110 * flight);
        if (z > 0) {
          const dist = 2 + flight * (18 + hash(n + 3) * 15);
          shards.rect(x + Math.round(dx * dist), y + Math.round(dy * dist - z), 1 + j % 2, 1);
        }
      }

      // 每行切出参差的断面。所有破口合在同一路径里，重叠处不会留下冰边。
      const r = Math.round(radius * remaining * Math.min(1, Math.max(0, (t - 0.08) / 0.12)));
      if (!r) continue;
      for (let dy = -r; dy <= r; dy++) {
        const span = Math.sqrt(r * r - dy * dy);
        const left = Math.floor(span + hash(seed + dy) * 2);
        const right = Math.floor(span + hash(seed - dy + 33) * 2);
        holes.rect(x - left, y + dy, left + right + 1, 1);
      }
    }

  }

  function draw(ctx: CanvasRenderingContext2D, time: number, drawWater: () => void) {
    ctx.drawImage(texture, 0, 0);
    if (!impacts.length) return;
    updateMask(time);
    ctx.save();
    ctx.clip(river);
    ctx.fillStyle = p.crack;
    ctx.fill(cracks);
    ctx.translate(0, -2);
    ctx.fill(holes);
    ctx.translate(0, 3);
    ctx.fillStyle = p.gleam;
    ctx.fill(holes);
    ctx.translate(0, -1);
    ctx.clip(holes);
    ctx.clearRect(0, 0, texture.width, texture.height);
    drawWater();
    ctx.restore();

    ctx.fillStyle = p.rim;
    ctx.translate(0, 1);
    ctx.fill(shards);
    ctx.translate(0, -1);
    ctx.fillStyle = p.gleam;
    ctx.fill(shards);
  }

  return { rebuild, hit, draw, get frozen() { return impacts.length === 0; } };
}
