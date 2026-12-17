import { getPalette } from "./palette";
import { createPond } from "./pond";
import type { Scene } from "./settings";
import { createIce, iceColors } from "./winter/ice";

export function createStream(scene: Scene) {
  const bgWrap = document.querySelector<HTMLElement>("[data-pixel-stream-bg]");
  const staticCanvas = bgWrap?.querySelector<HTMLCanvasElement>("[data-pixel-stream-static]");
  const animCanvas = bgWrap?.querySelector<HTMLCanvasElement>("[data-pixel-stream-anim]");
  if (!staticCanvas || !animCanvas) return;
  let palette = getPalette(scene.season, scene.theme);

  // 每颗逻辑像素固定 5x5 CSS px，保持清晰复古像素颗粒感且永不拉伸
  const PIXEL_SIZE = 5;
  let pxW = Math.max(80, Math.ceil(window.innerWidth / PIXEL_SIZE));
  let pxH = Math.max(80, Math.ceil(window.innerHeight / PIXEL_SIZE));
  let stripLeft = 0;
  let stripW = pxW;

  const staticCtx = staticCanvas.getContext("2d", { alpha: false })!;
  const animCtx = animCanvas.getContext("2d")!;

  // 固定河道：沿着画面左侧（约 16% 宽度处，窄屏移到右侧边缘留白处）自上而下优雅流淌
  function riverCenterX(ny: number) {
    const baseRatio = pxW < 150 ? 0.82 : 0.16;
    const sway = Math.min(pxW * 0.045, 14);
    return pxW * baseRatio + sway * Math.sin(ny * Math.PI * 1.85 + 0.3);
  }

  function riverHalfW(ny: number) {
    const base = Math.max(12, Math.min(pxW * 0.068, 22));
    return base + 2.2 * Math.sin(ny * Math.PI * 2.4);
  }

  // 精确计算河道动态走廊的水平包围盒（包含两岸摇曳花、涟漪与萤火虫）
  function updateStripBounds() {
    let minX = pxW;
    let maxX = 0;
    const pad = 34;
    for (let i = 0; i <= 20; i++) {
      const ny = i / 20;
      const cx = riverCenterX(ny);
      const hw = riverHalfW(ny);
      if (cx - hw - pad < minX) minX = cx - hw - pad;
      if (cx + hw + pad > maxX) maxX = cx + hw + pad;
    }
    stripLeft = Math.max(0, Math.floor(minX));
    const stripRight = Math.min(pxW, Math.ceil(maxX));
    stripW = Math.max(1, stripRight - stripLeft);

    staticCanvas!.width = pxW;
    staticCanvas!.height = pxH;
    staticCanvas!.style.width = `${pxW * PIXEL_SIZE}px`;
    staticCanvas!.style.height = `${pxH * PIXEL_SIZE}px`;

    animCanvas!.width = stripW;
    animCanvas!.height = pxH;
    animCanvas!.style.left = `${stripLeft * PIXEL_SIZE}px`;
    animCanvas!.style.width = `${stripW * PIXEL_SIZE}px`;
    animCanvas!.style.height = `${pxH * PIXEL_SIZE}px`;
  }

  // 确定性伪随机，resize 时草和花不会乱跳
  function hash(n: number) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  const grass = Array.from({ length: 140 }, (_, i) => ({
    ny: hash(i * 3 + 1),
    side: i % 2 === 0 ? -1 : 1,
    // 紧邻两岸与散落全屏草地混合
    nearBank: i < 80,
    dist: 3 + Math.floor(hash(i * 3 + 2) * 18),
    nx: hash(i * 3 + 5),
    shade: (i % 3) as 0 | 1 | 2,
  }));

  const flowers = Array.from({ length: 34 }, (_, i) => ({
    ny: hash(i * 7 + 11),
    side: i % 2 === 0 ? -1 : 1,
    nearBank: i < 24,
    dist: 4 + Math.floor(hash(i * 7 + 13) * 16),
    nx: hash(i * 7 + 17),
    colorIdx: (i % 3) as 0 | 1 | 2,
    phase: i * 1.37,
  }));

  const stones = [
    { ny: 0.14, lane: -0.45, w: 5, h: 3 },
    { ny: 0.33, lane: 0.38, w: 6, h: 3 },
    { ny: 0.54, lane: -0.32, w: 5, h: 3 },
    { ny: 0.74, lane: 0.42, w: 6, h: 4 },
    { ny: 0.9, lane: -0.25, w: 4, h: 3 },
  ];

  const sparkles = Array.from({ length: 38 }, (_, i) => ({
    ny: hash(i * 11 + 1),
    lane: -0.72 + hash(i * 11 + 2) * 1.44,
    len: 2 + (i % 4),
    speed: 0.045 + (i % 3) * 0.018,
  }));

  const leaves = [
    { ny: 0.15, lane: -0.28, speed: 0.032 },
    { ny: 0.52, lane: 0.25, speed: 0.026 },
    { ny: 0.84, lane: -0.1, speed: 0.03 },
  ];

  // 春汛偶尔带下一大一小两片残冰，沿弯曲的河道各自漂流。
  const floes = [
    { offset: 0, lane: -0.38, speed: 0.049, width: 7 },
    { offset: 2.8, lane: 0.18, speed: 0.052, width: 4 },
  ];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let seasonStart = performance.now() * 0.001;

  function drawSpringIce(time: number) {
    const elapsed = time - seasonStart;
    const cycle = Math.floor(elapsed / 52);
    const ice = iceColors[scene.theme];
    for (const { offset, lane, speed, width } of floes) {
      const ny = (elapsed % 52 - offset) * speed - 0.04;
      if (ny < -0.04 || ny > 1.04) continue;
      const drift = Math.sin(time * 0.75 + offset) * 1.2;
      const side = cycle % 2 ? -lane : lane;
      const x = Math.round(riverCenterX(ny) + side * (riverHalfW(ny) - 5) + drift) - stripLeft;
      const y = Math.round(ny * pxH);
      const left = x - Math.floor(width / 2);
      animCtx.fillStyle = ice.crack;
      animCtx.fillRect(left + 2, y + 2, width - 2, 1);
      animCtx.fillStyle = ice.base;
      animCtx.fillRect(left + 1, y, width - 1, 2);
      animCtx.fillStyle = ice.frost;
      animCtx.fillRect(left, y - 1, width - 1, 2);
      animCtx.fillStyle = ice.gleam;
      animCtx.fillRect(left, y - 1, 2, 1);
      if (width > 4) {
        animCtx.fillRect(left + 1, y - 2, 3, 1);
        animCtx.fillRect(left + 4, y, 2, 1);
      }
    }
  }

  interface Fish {
    ny: number;
    lane: number;
    dir: 1 | -1;
    baseSpeed: number;
    boost: number;
    phase: number;
  }

  const fishes: Fish[] = [
    { ny: 0.2, lane: -0.24, dir: 1, baseSpeed: 0.036, boost: 0, phase: 0 },
    { ny: 0.55, lane: 0.28, dir: -1, baseSpeed: 0.03, boost: 0, phase: 2.1 },
    { ny: 0.82, lane: 0.02, dir: 1, baseSpeed: 0.04, boost: 0, phase: 4.3 },
  ];

  const fireflies = Array.from({ length: 24 }, (_, i) => ({
    ny: hash(i * 13 + 3),
    side: i % 2 === 0 ? -1 : 1,
    dist: 4 + Math.floor(hash(i * 13 + 5) * 26),
    phase: i * 1.9,
  }));

  let ice: ReturnType<typeof createIce> | undefined;
  let pond: ReturnType<typeof createPond> | undefined;
  const ripples: { x: number; y: number; birth: number }[] = [];

  const onWindowClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    // 点击链接、按钮、输入框等交互元素时不触发水面点击
    if (target?.closest("a, button, input, textarea, summary, details, [data-season-stage]")) return;

    const rx = e.clientX / PIXEL_SIZE;
    const ry = e.clientY / PIXEL_SIZE;
    const now = performance.now() * 0.001;
    if (ice) {
      const surface = ice.hit(Math.floor(rx) - stripLeft, Math.floor(ry), now);
      if (surface === "bank") return;
    } else {
      const ny = Math.max(0, Math.min(1, ry / pxH));
      if (Math.abs(rx - riverCenterX(ny)) > riverHalfW(ny) + 6) return;
    }

    pond?.disturb(rx, ry, now);
    ripples.push({ x: rx, y: ry, birth: now });
    if (ripples.length > 6) ripples.shift();

    for (const f of fishes) {
      const fy = f.ny * pxH;
      const fx = riverCenterX(f.ny) + f.lane * (riverHalfW(f.ny) - 4);
      const dist = Math.hypot(fx - rx, fy - ry);
      if (dist < 48) {
        f.dir = fy >= ry ? 1 : -1;
        f.boost = 0.18;
      }
    }

    // 交互瞬间立即切入高帧率爆发模式，让涟漪与惊鱼丝滑响应
    kickBoostFrame();
  };
  window.addEventListener("click", onWindowClick);

  const IDLE_INTERVAL = 83;  // ~12 FPS 平时舒缓省电
  const BOOST_INTERVAL = 22; // ~45 FPS 点击涟漪 / 惊鱼时临时拉高帧率
  let lastTime = 0;
  let loopTimer = 0;
  let running = false;

  function drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number, shade: number, sway = 0) {
    ctx.fillStyle = palette.flowers[shade];
    if (scene.season === "winter") {
      ctx.fillRect(x - 1, y, 4, 1);
      ctx.fillRect(x, y - 1, 2, 1);
    } else if (scene.season === "autumn") {
      ctx.fillRect(x, y - 1, 2, 2);
      ctx.fillRect(x - 1, y + 1, 1, 1);
    } else if (scene.season === "spring" && shade === 1) {
      ctx.fillRect(x + sway, y - 1, 1, 1);
      ctx.fillStyle = palette.leafHi;
      ctx.fillRect(x + sway - 1, y - 1, 1, 1);
      ctx.fillRect(x + sway + 1, y - 1, 1, 1);
      ctx.fillRect(x + sway, y - 2, 1, 1);
      ctx.fillStyle = palette.flowerStem;
      ctx.fillRect(x, y, 1, 2);
      ctx.fillRect(x - 1, y, 1, 1);
    } else if (scene.season === "spring" && shade === 2) {
      ctx.fillRect(x + sway - 1, y - 2, 2, 1);
      ctx.fillRect(x + 1, y - 1, 1, 2);
      ctx.fillStyle = palette.flowerStem;
      ctx.fillRect(x, y - 1, 1, 3);
    } else {
      ctx.fillRect(x + sway, y - 1, 1, 1);
      ctx.fillRect(x + sway - 1, y, 3, 1);
      ctx.fillStyle = palette.flowerStem;
      ctx.fillRect(x, y, 1, 2);
    }
  }

  function rebuildStaticLayer() {
    const p = palette;
    staticCtx.imageSmoothingEnabled = false;

    // 1. 全屏柔和像素草地
    staticCtx.fillStyle = p.grassBg;
    staticCtx.fillRect(0, 0, pxW, pxH);

    // 2. 水与冰共用逐行取整的边界，避免岸边漏出一列水。
    const banks = scene.season === "winter" ? new Array<{ center: number; half: number }>() : null;
    for (let y = 0; y < pxH; y++) {
      const ny = y / pxH;
      const cx = Math.round(riverCenterX(ny));
      const hw = Math.round(riverHalfW(ny));
      banks?.push({ center: cx - stripLeft, half: hw });

      staticCtx.fillStyle = p.grassMid;
      staticCtx.fillRect(cx - hw - 5, y, hw * 2 + 10, 1);

      staticCtx.fillStyle = p.sand;
      staticCtx.fillRect(cx - hw - 2, y, hw * 2 + 4, 1);

      staticCtx.fillStyle = p.waterShallow;
      staticCtx.fillRect(cx - hw, y, hw * 2, 1);

      staticCtx.fillStyle = p.waterMid;
      staticCtx.fillRect(cx - hw + 3, y, Math.max(1, hw * 2 - 6), 1);

      staticCtx.fillStyle = p.waterDeep;
      staticCtx.fillRect(cx - hw + 7, y, Math.max(1, hw * 2 - 14), 1);
    }

    if (scene.season === "summer") pond ??= createPond(riverCenterX, riverHalfW);
    else pond = undefined;
    if (banks) {
      ice ??= createIce(hash);
      ice.rebuild(scene.theme, stripW, banks);
    } else {
      ice = undefined;
    }

    // 3. 岸边与草地小草簇
    for (const g of grass) {
      const gy = Math.round(g.ny * pxH);
      const cx = Math.round(riverCenterX(g.ny));
      const hw = Math.round(riverHalfW(g.ny));
      const gx = g.nearBank
        ? cx + g.side * (hw + g.dist)
        : Math.round(g.nx * pxW);
      if (Math.abs(gx - cx) < hw + 3) continue;
      if (gx < 1 || gx > pxW - 3 || gy < 1 || gy > pxH - 3) continue;
      staticCtx.fillStyle = p.grassTufts[g.shade];
      staticCtx.fillRect(gx, gy, 1, 2);
      staticCtx.fillRect(gx + 1, gy + 1, 1, 1);
    }

    // 4a. 远岸静花画进静态层（0 FPS 零开销）
    for (const fl of flowers) {
      if (fl.nearBank) continue;
      const fy = Math.round(fl.ny * pxH);
      const cx = Math.round(riverCenterX(fl.ny));
      const hw = Math.round(riverHalfW(fl.ny));
      const fx = Math.round(fl.nx * pxW);
      if (Math.abs(fx - cx) < hw + 4) continue;
      if (fx < 3 || fx > pxW - 3 || fy < 3 || fy > pxH - 3) continue;
      drawPlant(staticCtx, fx, fy, fl.colorIdx);
    }

    // 5. 水底鹅卵石
    for (const st of stones) {
      const sy = Math.round(st.ny * pxH);
      const sx = Math.round(
        riverCenterX(st.ny) + st.lane * (riverHalfW(st.ny) - 4)
      );
      staticCtx.fillStyle = p.stoneDark;
      staticCtx.fillRect(sx, sy, st.w, st.h);
      staticCtx.fillStyle = p.stoneLight;
      staticCtx.fillRect(sx + 1, sy, Math.max(1, st.w - 2), 1);
    }
  }

  const resize = () => {
    pxW = Math.max(80, Math.ceil(window.innerWidth / PIXEL_SIZE));
    pxH = Math.max(80, Math.ceil(window.innerHeight / PIXEL_SIZE));
    updateStripBounds();
    ripples.length = 0;
    rebuildStaticLayer();
    kickBoostFrame();
  };
  resize();
  window.addEventListener("resize", resize);

  function drawDynamic() {
    if (document.hidden) return;

    const nowMs = performance.now();
    const time = nowMs * 0.001;
    const dt = Math.min(lastTime ? time - lastTime : 0.08, 0.15);
    lastTime = time;

    animCtx.imageSmoothingEnabled = false;
    animCtx.clearRect(0, 0, stripW, pxH);

    // 4b. 岸边微风轻摇的像素小野花（仅画在窄河道动态层内）
    for (const fl of flowers) {
      if (!fl.nearBank) continue;
      const fy = Math.round(fl.ny * pxH);
      const cx = Math.round(riverCenterX(fl.ny));
      const hw = Math.round(riverHalfW(fl.ny));
      const fx = cx + fl.side * (hw + fl.dist) - stripLeft;
      if (fx < 2 || fx > stripW - 3 || fy < 3 || fy > pxH - 3) continue;
      const sway = Math.sin(time * 1.8 + fl.phase) > 0.65 ? 1 : 0;
      drawPlant(animCtx, fx, fy, fl.colorIdx, sway);
    }

    if (ice) {
      ice.draw(animCtx, time, () => drawWater(time, dt));
      return ripples.length > 0;
    }
    return drawWater(time, dt);
  }

  function drawWater(time: number, dt: number) {
    const p = palette;
    // 6. 水底像素小鱼影
    let hasBoost = false;
    for (const f of fishes) {
      const speed = f.baseSpeed + f.boost;
      f.ny += f.dir * speed * dt;
      f.boost *= Math.pow(0.15, dt);
      if (f.boost < 0.004) f.boost = 0;
      else hasBoost = true;

      if (f.ny > 1.06) f.ny = -0.06;
      if (f.ny < -0.06) f.ny = 1.06;

      const clampedNy = Math.max(0, Math.min(1, f.ny));
      const fy = Math.round(f.ny * pxH);
      const fx =
        Math.round(
          riverCenterX(clampedNy) +
            f.lane * (riverHalfW(clampedNy) - 5) +
            Math.sin(time * 2.2 + f.phase) * 0.9
        ) - stripLeft;
      const tailWag =
        Math.sin(time * (f.boost > 0.02 ? 22 : 7) + f.phase) > 0 ? 1 : -1;

      animCtx.fillStyle = p.fishBody;
      animCtx.fillRect(fx, fy, 2, 4);
      animCtx.fillRect(fx, f.dir > 0 ? fy + 4 : fy - 1, 1, 1);
      animCtx.fillStyle = p.fishFin;
      const tailY = f.dir > 0 ? fy - 1 : fy + 4;
      animCtx.fillRect(fx + (tailWag > 0 ? 0 : 1), tailY, 1, 1);
      animCtx.fillRect(fx + (tailWag > 0 ? -1 : 2), tailY - f.dir, 1, 1);
    }

    // 7. 顺流而下的像素波光
    animCtx.fillStyle = p.sparkle;
    for (const sp of sparkles) {
      const ny = (sp.ny + time * sp.speed) % 1;
      const sy = Math.round(ny * pxH);
      const sx =
        Math.round(riverCenterX(ny) + sp.lane * (riverHalfW(ny) - 3)) -
        stripLeft;
      animCtx.fillRect(sx, sy, 1, sp.len);
    }

    // 8. 水面上漂过的花瓣、叶子或碎冰
    for (const leaf of leaves) {
      const ny = (leaf.ny + time * leaf.speed) % 1;
      const ly = Math.round(ny * pxH);
      const bob = Math.round(Math.sin(time * 2.2 + leaf.ny * 10) * 0.8);
      const lx =
        Math.round(
          riverCenterX(ny) + leaf.lane * (riverHalfW(ny) - 4) + bob
        ) - stripLeft;
      animCtx.fillStyle = p.leafMain;
      animCtx.fillRect(lx, ly, 3, 2);
      animCtx.fillStyle = p.leafHi;
      animCtx.fillRect(lx + 1, ly, 1, 1);
    }

    if (scene.season === "spring" && !reduceMotion.matches) drawSpringIce(time);

    // 9. 点击水面像素涟漪
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      const age = time - r.birth;
      if (age > 1.0) {
        ripples.splice(i, 1);
        continue;
      }
      const rx = Math.round(r.x) - stripLeft;
      const ry = Math.round(r.y);
      const rad = Math.round(2 + age * 9);
      // 离散两段实色涟漪，无半透明渐变
      animCtx.fillStyle = age < 0.55 ? p.sparkle : p.waterShallow;
      animCtx.fillRect(rx - rad, ry, 2, 1);
      animCtx.fillRect(rx + rad - 1, ry, 2, 1);
      const span = Math.max(2, Math.round(rad * 1.1));
      animCtx.fillRect(rx - Math.round(span / 2), ry - Math.round(rad * 0.5), span, 1);
      animCtx.fillRect(rx - Math.round(span / 2), ry + Math.round(rad * 0.5), span, 1);
    }

    if (pond?.draw(animCtx, scene.theme, stripLeft, pxH, time, reduceMotion.matches)) hasBoost = true;

    // 10. 夜晚萤火虫
    if (scene.theme === "night" && scene.season === "summer") {
      for (const ff of fireflies) {
        const glow = Math.pow(0.5 + 0.5 * Math.sin(time * 2.4 + ff.phase), 2.5);
        if (glow < 0.15) continue;
        const fy = Math.round(ff.ny * pxH + Math.sin(time * 0.9 + ff.phase) * 3);
        const clampedNy = Math.max(0, Math.min(1, fy / pxH));
        const fx =
          Math.round(
            riverCenterX(clampedNy) +
              ff.side * (riverHalfW(clampedNy) + ff.dist) +
              Math.cos(time * 1.3 + ff.phase) * 2
          ) - stripLeft;
        if (fx < 2 || fx > stripW - 2 || fy < 2 || fy > pxH - 2) continue;
        // 离散实色萤火虫闪烁：亮态 3×3 像素十字光晕 + 亮芯，弱态 1×1 像素点
        if (glow > 0.65) {
          animCtx.fillStyle = "#fde047";
          animCtx.fillRect(fx - 1, fy, 3, 1);
          animCtx.fillRect(fx, fy - 1, 1, 3);
          animCtx.fillStyle = "#fef9c3";
          animCtx.fillRect(fx, fy, 1, 1);
        } else {
          animCtx.fillStyle = "#fde047";
          animCtx.fillRect(fx, fy, 1, 1);
        }
      }
    }

    return hasBoost || ripples.length > 0;
  }

  function scheduleNext(isBurst: boolean) {
    // 整条溪面封冻后画面静止，点击、切换场景或调整尺寸会重新唤醒。
    if (!running || document.hidden || ice?.frozen) return;
    loopTimer = window.setTimeout(() => {
      loopTimer = 0;
      const burst = Boolean(drawDynamic());
      scheduleNext(burst);
    }, isBurst ? BOOST_INTERVAL : IDLE_INTERVAL);
  }

  function kickBoostFrame() {
    if (!running || document.hidden) return;
    if (loopTimer) {
      window.clearTimeout(loopTimer);
      loopTimer = 0;
    }
    const burst = Boolean(drawDynamic());
    scheduleNext(burst);
  }

  const startLoop = () => {
    if (running) return;
    running = true;
    lastTime = 0;
    const burst = Boolean(drawDynamic());
    scheduleNext(burst);
  };

  const stopLoop = () => {
    running = false;
    if (loopTimer) {
      window.clearTimeout(loopTimer);
      loopTimer = 0;
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  startLoop();
  return {
    update(next: Scene) {
      if (scene.season !== next.season) {
        seasonStart = performance.now() * 0.001;
        ripples.length = 0;
        for (const f of fishes) f.boost = 0;
      }
      scene = next;
      palette = getPalette(next.season, next.theme);
      rebuildStaticLayer();
      kickBoostFrame();
    },
    destroy() {
      stopLoop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", resize);
      window.removeEventListener("click", onWindowClick);
    },
  };
}
