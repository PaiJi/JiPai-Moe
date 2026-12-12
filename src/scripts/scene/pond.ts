import type { TimeTheme } from "./settings";

const colors = {
  day: { shade: "#358275", leaf: "#69b86b", light: "#abe579", petal: "#fff2ea", bloom: "#f485a1", eye: "#254559" },
  sunset: { shade: "#587863", leaf: "#98b85d", light: "#e4da74", petal: "#fff2ce", bloom: "#ed796c", eye: "#413948" },
  night: { shade: "#164258", leaf: "#306c68", light: "#76a78a", petal: "#d7cfe5", bloom: "#ad799c", eye: "#10243a" },
};

export function createPond(center: (ny: number) => number, half: (ny: number) => number) {
  const pads = [0.055, 0.32, 0.72, 0.91];
  let dive = -Infinity;
  let frogX = 0, frogY = 0;
  function disturb(x: number, y: number, time: number) {
    if (time - dive > 4 && Math.hypot(x - frogX, y - frogY) < 12) dive = time;
  }

  function draw(ctx: CanvasRenderingContext2D, theme: TimeTheme, left: number, height: number, time: number, reduce: boolean) {
    const p = colors[theme];
    const t = reduce ? 0 : time;
    function rect(color: string, x: number, y: number, w: number, h: number) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x) - left, Math.round(y), w, h);
    }
    function ring(x: number, y: number, age: number) {
      if (age < 0 || age > 0.8 || reduce) return;
      const r = 1 + age * 6;
      ctx.globalAlpha = 0.8 - age;
      rect(p.petal, x - r, y, 2, 1);
      rect(p.petal, x + r, y, 2, 1);
      rect(p.petal, x - 1, y + r / 2, 4, 1);
      rect(p.petal, x - 1, y - r / 2, 4, 1);
      ctx.globalAlpha = 1;
    }
    pads.forEach((ny, i) => {
      const x = Math.round(center(ny) + (i % 2 ? 1 : -1) * (half(ny) - 6));
      const y = Math.round(ny * height + Math.sin(t * 1.5 + i) * 0.65);
      rect(p.shade, x - 4, y, 9, 3);
      rect(p.shade, x - 2, y + 3, 5, 1);
      rect(p.leaf, x - 4, y - 1, 9, 3);
      rect(p.leaf, x - 2, y - 2, 5, 5);
      rect(p.light, x - 3, y - 1, 4, 1);
      rect(p.shade, x + 1, y, 4, 1);
      if (i === 2) {
        rect(p.bloom, x - 2, y - 3, 5, 2);
        rect(p.petal, x - 1, y - 4, 3, 2);
        rect("#e9b544", x, y - 3, 1, 1);
      }
      if (i !== 0) return;
      const age = time - dive;
      frogX = x;
      frogY = y - 2;
      ring(x + 7, y + 6, age - 0.38);
      if (age < 4) {
        if (age >= 0.38 || reduce) return;
        const u = age / 0.38;
        frogX += Math.round(7 * u);
        frogY += Math.round(7 * u - 20 * u * (1 - u));
      }
      rect(p.shade, frogX - 3, frogY, 7, 2);
      rect(p.light, frogX - 2, frogY - 2, 5, 3);
      rect(p.petal, frogX - 1, frogY, 3, 1);
      for (const eye of [-2, 1]) {
        rect(p.leaf, frogX + eye, frogY - 3, 2, 2);
        rect(p.eye, frogX + eye + 1, frogY - 3, 1, 1);
      }
    });
    if (theme !== "night") {
      const age = t % 8;
      const ny = 0.81 + Math.sin(t * Math.PI / 4) * 0.05;
      const x = center(ny) + Math.sin(t * Math.PI / 2) * 5;
      const y = ny * height - Math.min(6, Math.min(age, 8 - age) * 12);
      ring(center(0.81), height * 0.81, age);
      rect(p.petal, x - 3, y - 1, 7, 1);
      if (Math.sin(t * 22) > 0) rect(p.petal, x - 2, y + 1, 5, 1);
      rect(p.eye, x, y - 2, 1, 5);
      rect(p.bloom, x, y - 1, 1, 3);
    }
    return !reduce && time - dive < 0.4;
  }
  return { draw, disturb };
}
