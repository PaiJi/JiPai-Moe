import {
  CLEARANCE, FALL_DISTANCE, MAX_STEP, advanceFall, freshBall, getDefaultState,
  openSpaces, rollingVelocity, type Snowman,
} from "./model";
import { createSnowView } from "./view";
import { mountPenguins } from "./penguins";

export function mountWinter(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-snow-playground]");
  if (!stage || stage.dataset.snowBound === "1") return;
  stage.dataset.snowBound = "1";

  const ballEls = Array.from(stage.querySelectorAll<HTMLButtonElement>("[data-snowball]"));
  const snowmanTemplate = stage.querySelector<HTMLTemplateElement>("[data-snowman-template]")?.content.firstElementChild;
  if (ballEls.length !== 2 || !snowmanTemplate) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = stage.getBoundingClientRect().width;

  // 仅在内存里跨页面切换（ClientRouter）保持状态；手动刷新页面时恢复初始雪人
  const state = window.__jipaiSnowState ??= getDefaultState();
  for (const b of state.balls) {
    if (!b.falling) b.vx = 0;
  }

  const view = createSnowView(stage, ballEls, snowmanTemplate, reduceMotion);
  const { spawnPuff, showToast } = view;
  state.snowmen.forEach(snowman => view.addSnowman(snowman));

  let drag: { idx: number; pointerId: number; offset: number; target: number } | null = null;
  let physicsRaf = 0;
  let lastTime = 0;
  let puffAccum = 0;

  const endDrag = () => {
    if (!drag) return;
    const { idx, pointerId } = drag;
    drag = null;
    const el = ballEls[idx];
    if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
  };

  const spawnPair = ({ left, right }: { left: number; right: number }) => {
    const mid = (left + right) / 2;
    const offset = Math.min(0.075, (right - left) / 2);
    state.balls = [freshBall(mid - offset), freshBall(mid + offset, 13)];
  };

  const respawnBall = (idx: number) => {
    const other = state.balls[1 - idx];
    const spaces = openSpaces(state.snowmen.map(s => s.x));
    // 优先回到同伴旁边，避免重新开局必须先撞碎一排雪人。
    const room = spaces.find(g => other.x >= g.left && other.x <= g.right);
    if (room && room.right - room.left >= CLEARANCE) {
      const dir = other.x < (room.left + room.right) / 2 ? 1 : -1;
      const x = Math.max(room.left, Math.min(room.right, other.x + dir * 0.15));
      if (Math.abs(x - other.x) >= 0.045) {
        state.balls[idx] = freshBall(x);
        spawnPuff(x, 5, 22);
        return;
      }
    }
    // 另一颗可能正在被推动或掉落，只替换碎掉的那一颗。
    const gap = openSpaces([...state.snowmen.map(s => s.x), other.x])[0] ?? spaces[0];
    const x = (gap.left + gap.right) / 2;
    state.balls[idx] = freshBall(x);
    spawnPuff(x, 5, 22);
  };

  const buildSnowman = (facing: Snowman["facing"]) => {
    endDrag();
    const headIdx = state.balls[0].size <= state.balls[1].size ? 0 : 1;
    const head = state.balls[headIdx];
    const body = state.balls[1 - headIdx];
    const occupied = state.snowmen.map(s => s.x);
    const spaces = openSpaces(occupied);
    const center = body.x;
    // 靠近雪人时稍微挪开，给两顶礼帽留出间距。
    const gap = spaces.find(g => center >= g.left - CLEARANCE && center <= g.right + CLEARANCE) ?? spaces[0];
    const x = Math.max(gap.left, Math.min(gap.right, center));
    const room = openSpaces([...occupied, x])[0];
    if (!room || room.right - room.left < CLEARANCE) {
      spawnPair(spaces[0]);
      showToast(x, "这里有点挤，撞开个空位吧！");
      return;
    }

    const snowman = {
      x,
      facing,
      head: { size: head.size, rot: head.rot },
      body: { size: body.size, rot: body.rot },
    };
    state.snowmen.push(snowman);
    view.addSnowman(snowman, { balls: state.balls, headIdx, width });
    spawnPair(room);
    spawnPuff(x, 4, 26);
  };

  // 拖动和松手后的余速走同一条碰撞路径。分段检查，快划也不会穿过另一颗球。
  const roll = (idx: number, distance: number) => {
    const b = state.balls[idx];
    const other = state.balls[1 - idx];
    const steps = Math.ceil(Math.abs(distance) / 5);
    const dx = distance / steps;
    for (let step = 0; step < steps; step++) {
      const next = b.x + dx / width;
      if (next < 0 || next > 1) {
        const dir = Math.sign(dx);
        b.x = next;
        b.vx = dir * Math.max(12, Math.abs(b.vx));
        b.spin = b.vx / (b.size / 2);
        b.falling = true;
        if (drag?.idx === idx) endDrag();
        spawnPuff(b.x, 4, 14);
        return;
      }

      const hit = state.snowmen.find(s =>
        Math.abs(next - s.x) * width <= (b.size + s.body.size) / 2 && (s.x - b.x) * dx > 0
      );
      if (hit) {
        if (drag?.idx === idx) endDrag();
        state.snowmen.splice(state.snowmen.indexOf(hit), 1);
        b.vx = 0;
        b.respawnIn = reduceMotion.matches ? 0.01 : 0.32;
        spawnPuff(next, 10, b.size * 2, 6);
        view.shatter(hit, Math.sign(dx));
        return;
      }

      const oldSize = b.size;
      b.x = next;
      b.size = Math.min(26, b.size + Math.abs(dx) / 26);
      b.rot += dx / ((oldSize + b.size) / 4);
      if (!other.falling && !other.respawnIn && Math.abs(b.x - other.x) * width <= (b.size + other.size) / 2 + 2) {
        buildSnowman(dx < 0 ? "left" : "right");
        return;
      }
    }
    puffAccum += Math.abs(distance);
    if (puffAccum >= 24) {
      puffAccum %= 24;
      spawnPuff(b.x, 1, 14);
    }
  };

  const advance = (dt: number) => {
    for (let idx = 0; idx < state.balls.length; idx++) {
      const b = state.balls[idx];
      if (b.respawnIn) {
        b.respawnIn -= dt;
        if (b.respawnIn <= 0) respawnBall(idx);
        continue;
      }
      if (b.falling) {
        advanceFall(b, width, dt);
        if (b.y >= FALL_DISTANCE || reduceMotion.matches) respawnBall(idx);
        continue;
      }

      const delta = drag?.idx === idx ? drag.target - b.x * width : null;
      if (delta === null && !b.vx) continue;
      const previous = b.vx;
      const velocity = rollingVelocity(b, delta, dt);
      // 雪沿提前减速，让球带着余速滚过边角。
      const toEdge = (velocity < 0 ? b.x : 1 - b.x) * width;
      b.vx = Math.sign(velocity) * Math.min(Math.abs(velocity), 36 + 10 * toEdge);
      const distance = (previous + b.vx) * dt / 2;
      if (distance) roll(idx, distance);
    }
  };

  const moving = () => state.balls.some((b, idx) =>
    b.respawnIn || b.falling || b.vx !== 0 || (drag?.idx === idx && Math.abs(drag.target - b.x * width) >= 0.05)
  );
  const advanceTo = (time: number) => {
    if (time <= lastTime || !width) return;
    const elapsed = Math.min(0.064, (time - lastTime) / 1000);
    lastTime = time;
    const steps = Math.ceil(elapsed / MAX_STEP);
    for (let step = 0; step < steps; step++) advance(elapsed / steps);
  };

  const stepPhysics = (time: number) => {
    physicsRaf = 0;
    if (!width) return;
    advanceTo(time);
    view.render(state.balls, width);
    if (moving()) physicsRaf = requestAnimationFrame(stepPhysics);
  };

  const ensurePhysics = () => {
    if (!physicsRaf && moving()) {
      lastTime = performance.now();
      physicsRaf = requestAnimationFrame(stepPhysics);
    }
  };

  ballEls.forEach((el, idx) => {
    el.addEventListener("pointerdown", e => {
      if (drag || state.balls[idx].falling || e.button !== 0) return;
      e.preventDefault();
      penguins.notifyUserActivity();
      const target = state.balls[idx].x * width;
      drag = { idx, pointerId: e.pointerId, offset: e.clientX - target, target };
      puffAccum = 0;
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener("pointermove", e => {
      if (drag?.pointerId !== e.pointerId) return;
      drag.target = e.clientX - drag.offset;
      ensurePhysics();
    });
    el.addEventListener("pointerup", e => {
      if (drag?.pointerId !== e.pointerId) return;
      // 先算完最后一帧推力，松手只撤掉推力，不重设球速。
      if (physicsRaf) advanceTo(performance.now());
      if (reduceMotion.matches && !state.balls[idx].falling) state.balls[idx].vx = 0;
      endDrag();
    });
    const cancel = (e: PointerEvent) => {
      if (drag?.pointerId === e.pointerId) endDrag();
    };
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("lostpointercapture", cancel);
  });

  const observer = new ResizeObserver(() => {
    const rect = stage.getBoundingClientRect();
    width = rect.width;
    // 右侧留到视口边缘，避免坠落时撑出横向滚动条。
    const gutter = Math.max(0, Math.min(72, document.documentElement.clientWidth - rect.right));
    stage.parentElement!.style.setProperty("--snow-gutter", `${gutter}px`);
    if (!width) endDrag();
    else ensurePhysics();
    view.render(state.balls, width);
  });
  observer.observe(stage);
  observer.observe(document.documentElement);
  window.addEventListener("blur", endDrag);

  // 致敬《马达加斯加的企鹅》：藏在井盖下，定时出动巡逻或替访客推雪球堆雪人
  const penguins = mountPenguins({
    stage,
    getWidth: () => width,
    getBalls: () => state.balls,
    getSnowmen: () => state.snowmen,
    isUserDragging: () => drag !== null,
    pushBall: (idx, dx) => roll(idx, dx),
    renderBalls: () => view.render(state.balls, width),
    spawnPuff,
    showToast,
    reduceMotion,
  });

  view.render(state.balls, width);

  return () => {
    endDrag();
    cancelAnimationFrame(physicsRaf);
    penguins.destroy();
    observer.disconnect();
    window.removeEventListener("blur", endDrag);
  };
}
