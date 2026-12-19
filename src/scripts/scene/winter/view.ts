import { FALL_DISTANCE, rateSnowman, type SnowLayer, type Snowman, type SnowballState } from "./model";

export function createSnowView(
  stage: HTMLElement,
  ballEls: HTMLButtonElement[],
  snowmanTemplate: Element,
  reduceMotion: MediaQueryList,
) {
  const snowmanEls = new Map<Snowman, HTMLButtonElement>();
  const sprites = ballEls.map(el => el.querySelector("svg")!);
  const blankSprite = sprites[0].cloneNode(true);
  const grains = sprites.map(svg => svg.querySelector<SVGGElement>(".nav-snow-grains")!);
  const spawnPuff = (xPct: number, count = 1, spread = 24, bottomPx = 8) => {
    for (let i = 0; i < count; i++) {
      const dot = document.createElement("span");
      dot.className = "nav-snow-puff";
      dot.style.left = `${Math.max(-4, Math.min(104, xPct * 100))}%`;
      dot.style.bottom = `${bottomPx + Math.round(Math.random() * 14)}px`;
      dot.style.setProperty("--px", `${Math.round((Math.random() - 0.5) * spread)}px`);
      dot.style.setProperty("--py", `${-8 - Math.round(Math.random() * 16)}px`);
      stage.appendChild(dot);
      window.setTimeout(() => dot.remove(), 520);
    }
  };

  const spawnSnowmanShatter = (snowman: Snowman, dir: number) => {
    if (reduceMotion.matches) return;
    const { scarf } = rateSnowman(snowman);
    const neck = 6 + snowman.body.size;
    const face = neck + snowman.head.size * 0.4;
    const pieces: Array<{
      w: number;
      h: number;
      bg: string;
      border?: string;
      startBottom: number;
      dx: number;
      peakY: number;
      endY: number;
      rot: number;
      dur: number;
    }> = [
      // 黑色小礼帽（从头顶飞出翻滚落下）
      { w: 9, h: 5, bg: "#1e293b", border: "0 2px 0 #ef4444 inset", startBottom: neck + snowman.head.size * 0.9, dx: dir * 24, peakY: -20, endY: 28, rot: dir * 180, dur: 0.72 },
      // 胡萝卜鼻
      { w: 5, h: 2, bg: "#f97316", startBottom: face, dx: dir * 30, peakY: -12, endY: 22, rot: dir * 220, dur: 0.65 },
      // 红围巾碎片
      { w: 7, h: 3, bg: scarf, startBottom: neck - 2, dx: dir * 18, peakY: -8, endY: 16, rot: dir * 110, dur: 0.62 },
      // 两根树枝手臂
      { w: 6, h: 2, bg: "#78350f", startBottom: neck - 5, dx: dir * 28, peakY: -14, endY: 15, rot: dir * 150, dur: 0.66 },
      { w: 6, h: 2, bg: "#78350f", startBottom: neck - 5, dx: -dir * 16, peakY: -11, endY: 14, rot: -dir * 130, dur: 0.62 },
      // 大中小雪块（主体崩裂）
      { w: 7, h: 7, bg: "#ffffff", border: "0 0 0 1px #93c5fd", startBottom: 14, dx: dir * 20, peakY: -12, endY: 10, rot: dir * 90, dur: 0.58 },
      { w: 6, h: 6, bg: "#ffffff", border: "0 0 0 1px #bae6fd", startBottom: face, dx: dir * 12, peakY: -18, endY: 19, rot: dir * 140, dur: 0.64 },
      { w: 5, h: 5, bg: "#e0f2fe", border: "0 0 0 1px #93c5fd", startBottom: 16, dx: -dir * 14, peakY: -10, endY: 11, rot: -dir * 90, dur: 0.56 },
      { w: 4, h: 4, bg: "#ffffff", border: "0 0 0 1px #bae6fd", startBottom: face - 3, dx: dir * 32, peakY: -15, endY: 18, rot: dir * 180, dur: 0.68 },
      { w: 4, h: 4, bg: "#ffffff", border: "0 0 0 1px #93c5fd", startBottom: 12, dx: -dir * 22, peakY: -8, endY: 8, rot: -dir * 120, dur: 0.55 },
    ];

    const leftPct = snowman.x * 100;
    for (const p of pieces) {
      const el = document.createElement("span");
      el.className = "nav-snowman-debris";
      el.style.left = `${leftPct}%`;
      el.style.bottom = `${p.startBottom}px`;
      el.style.width = `${p.w}px`;
      el.style.height = `${p.h}px`;
      el.style.background = p.bg;
      if (p.border) el.style.boxShadow = p.border;
      el.style.setProperty("--dx", `${Math.round(p.dx)}px`);
      el.style.setProperty("--peak-y", `${p.peakY}px`);
      el.style.setProperty("--end-y", `${p.endY}px`);
      el.style.setProperty("--rot", `${p.rot}deg`);
      el.style.setProperty("--dur", `${p.dur}s`);
      stage.appendChild(el);
      window.setTimeout(() => el.remove(), Math.round(p.dur * 1000) + 40);
    }
  };

  const showToast = (xPct: number, text: string, beside = false) => {
    const existing = stage.querySelector(".nav-snow-toast");
    if (existing) existing.remove();
    const el = document.createElement("span");
    el.className = "nav-snow-toast";
    el.setAttribute("role", "status");
    const stageRect = stage.getBoundingClientRect();
    el.textContent = text;
    stage.appendChild(el);
    const half = el.offsetWidth / 2;
    const at = xPct * stageRect.width;
    const tight = stageRect.top < el.offsetHeight + 8;
    const side = at < stageRect.width / 2 ? 1 : -1;
    let center = at;
    if (tight && Math.max(at, stageRect.width - at) >= 2 * half + 100) {
      // 顶部空间不足时，给整队企鹅留出位置，避开下面的导航链接。
      center += side * (half + 100);
      el.style.bottom = "18px";
      el.style.setProperty("left", `${center}px`, "important");
    } else {
      if (tight) el.classList.add("is-below");
      if (beside) center += side * (half + 26);
      el.style.left = `${Math.max(half, Math.min(stageRect.width - half, center))}px`;
    }
    window.setTimeout(() => el.remove(), 1650);
  };

  const addSnowman = (snowman: Snowman, origin?: { balls: SnowballState[]; headIdx: number; width: number }) => {
    const headIdx = origin?.headIdx;
    const el = snowmanTemplate.cloneNode(true) as HTMLButtonElement;
    const { head, body, x } = snowman;
    el.dataset.facing = snowman.facing;
    const { label, score, scarf } = rateSnowman(snowman);
    const lift = body.size - head.size * 0.12;
    const rating = `${label} · ${score} 分`;
    el.title = `${rating}，点我跳一下！`;
    el.setAttribute("aria-label", rating);
    el.style.left = `${x * 100}%`;
    el.style.width = `${Math.max(24, body.size)}px`;
    el.style.height = `${lift + head.size}px`;
    el.style.setProperty("--scarf", scarf);
    stage.appendChild(el);

    // 新堆的雪人直接接收滚动中的 SVG，换页时由保存的直径和雪粒角度还原。
    const mountLayer = (part: HTMLElement, layer: SnowLayer, bottom: number, idx?: number) => {
      const fresh = blankSprite.cloneNode(true) as SVGSVGElement;
      const sprite = idx === undefined ? fresh : sprites[idx];
      if (idx !== undefined) {
        sprite.replaceWith(fresh);
        sprites[idx] = fresh;
        grains[idx] = fresh.querySelector<SVGGElement>(".nav-snow-grains")!;
      }
      part.style.width = `${Math.round(layer.size / 2) * 2}px`;
      part.style.bottom = `${Math.round(bottom / 2) * 2}px`;
      sprite.style.transform = "";
      const snapDeg = Math.round(layer.rot / (Math.PI / 2)) * 90;
      sprite.querySelector<SVGGElement>(".nav-snow-grains")!.style.transform =
        reduceMotion.matches ? "none" : `rotate(${snapDeg}deg)`;
      part.prepend(sprite);
      if (!origin || idx === undefined || reduceMotion.matches) return;

      // 从碰撞点起跳，头部沿抛物线落在身体上，配饰在落定时出现。
      const dx = (origin.balls[idx].x - x) * origin.width;
      const frames = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const y = bottom * (1 - t) * (1 - 2 * t);
        return { transform: `translate(${dx * (1 - t)}px, ${y}px)` };
      });
      part.animate(frames, 280);
      part.lastElementChild!.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 125, delay: 200, fill: "backwards",
      });
    };
    mountLayer(el.querySelector<HTMLElement>("[data-body]")!, body, 0, headIdx === undefined ? undefined : 1 - headIdx);
    mountLayer(el.querySelector<HTMLElement>("[data-head]")!, head, lift, headIdx);
    el.addEventListener("animationend", () => el.classList.remove("is-hopping"));
    el.addEventListener("click", () => {
      triggerHop(el);
      spawnPuff(x, 4, 24);
      showToast(x, label, true);
    });
    snowmanEls.set(snowman, el);
    if (headIdx !== undefined) showToast(x, `造出了一个${label}！`, true);
  };

  const render = (balls: SnowballState[], width: number) => {
    ballEls.forEach((el, idx) => {
      const b = balls[idx];
      el.hidden = !!b.respawnIn;
      el.style.pointerEvents = b.falling ? "none" : "";
      const px = Math.round((b.x * width) / 2) * 2;
      const py = Math.round(b.y / 2) * 2;
      const snapSize = Math.round(b.size / 2) * 2;
      const snapDeg = Math.round(b.rot / (Math.PI / 2)) * 90;
      el.style.transform = `translate3d(calc(${px}px - 50%), ${py}px, 0)`;
      el.style.opacity = String(b.y > FALL_DISTANCE - 16 ? 0 : 1);
      sprites[idx].style.transform = `scale(${snapSize / 26})`;
      grains[idx].style.transform = reduceMotion.matches ? "none" : `rotate(${snapDeg}deg)`;
    });
  };

  const triggerHop = (el: HTMLButtonElement) => {
    if (reduceMotion.matches) return;
    if (el.classList.contains("is-hopping")) {
      el.classList.remove("is-hopping");
      void el.offsetWidth;
    }
    el.classList.add("is-hopping");
  };

  const shatter = (hit: Snowman, direction: number) => {
    snowmanEls.get(hit)?.remove();
    snowmanEls.delete(hit);
    spawnSnowmanShatter(hit, direction);
    stage.querySelector(".nav-snow-toast")?.remove();
  };

  return { addSnowman, shatter, render, spawnPuff, showToast };
}
