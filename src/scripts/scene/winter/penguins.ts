import type { SnowballState, Snowman } from "./model";
import { runBehaviour, type Activity, type Role } from "./penguinBehaviour";

interface PenguinOpsDeps {
  stage: HTMLElement;
  getWidth: () => number;
  getBalls: () => [SnowballState, SnowballState];
  getSnowmen: () => Snowman[];
  isUserDragging: () => boolean;
  pushBall: (idx: number, dx: number) => void;
  renderBalls: () => void;
  spawnPuff: (xPct: number, count?: number, spread?: number, bottomPx?: number) => void;
  showToast: (xPct: number, text: string, beside?: boolean) => void;
  reduceMotion: MediaQueryList;
}

const HATCH = 0.2;
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const arc = (t: number) => 4 * t * (1 - t);
const between = (a: number, b: number) => a + Math.random() * (b - a);

type Pose = "idle" | "walk" | "run" | "study" | "signal" | "crouch" | "push" | "slide" | "wave" | "caught" | "lean";

// 每只企鹅各有一条正在进行的行动和一个临时反应，反应结束后继续原来的事。
class Penguin {
  task?: Generator<void>;
  reaction?: Generator<void>;
  activity?: Activity;
  previous?: Activity;
  timer = 0;
  x = 0;
  y = 0;
  left = false;
  pose: Pose = "idle";
  rushed = false;
  interrupted = false;
  frozenUntil = 0;

  constructor(readonly role: Role, readonly el: HTMLButtonElement, readonly speed: number) {}

  get phase() { return this.el.dataset.phase ?? "hidden"; }
  set phase(value: string) { this.el.dataset.phase = value; }

  place(x: number, y = 0) {
    this.x = x;
    this.y = y;
    this.el.style.transform = `translate3d(calc(${Math.round(x)}px - 50%), ${Math.round(y)}px, 0)`;
  }

  act(pose: Pose, left = this.left) {
    this.left = left;
    this.pose = pose;
    this.el.toggleAttribute("data-left", left);
    this.el.dataset.pose = pose;
  }
}

export function mountPenguins(deps: PenguinOpsDeps) {
  const { stage, getWidth, getBalls, getSnowmen, isUserDragging, spawnPuff, reduceMotion } = deps;
  const squad = stage.querySelector<HTMLElement>("[data-penguin-squad]")!;
  const hatch = stage.querySelector<HTMLButtonElement>("[data-penguin-hatch]")!;
  const member = (name: Role, speed: number) =>
    new Penguin(name, squad.querySelector<HTMLButtonElement>(`[data-penguin="${name}"]`)!, speed);
  const skipper = member("skipper", 78);
  const analyst = member("kowalski", 53);
  const rico = member("rico", 105);
  const junior = member("private", 66);
  const crew = [skipper, junior, analyst, rico];
  const flake = squad.querySelector<SVGSVGElement>('[data-prop="flake"]')!;
  const fish = squad.querySelector<SVGSVGElement>('[data-prop="fish"]')!;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  let width = 0, home = 0;
  let lastActivity = performance.now();
  let raf = 0, lastTime = 0, dt = 0;
  let atHatch: Penguin | undefined;
  let near: Penguin | undefined;
  let lastCalled: Penguin | undefined;
  let hidingBehind: Snowman | undefined;

  function prop(el: SVGSVGElement, x: number, height: number) {
    el.style.display = "block";
    el.style.transform = `translate(calc(${Math.round(x)}px - 50%), -${Math.round(height)}px)`;
  }

  function* beat(ms: number, update?: (progress: number) => void) {
    for (let elapsed = 0; elapsed < ms; elapsed += dt) {
      update?.(elapsed / ms);
      yield;
    }
    update?.(1);
  }

  function* pause(p: Penguin, pose: Pose, ms: number, left = p.left) {
    p.act(pose, left);
    yield* beat(ms);
  }

  function slideHeight(x: number) {
    let lift = 0;
    for (const ball of getBalls()) {
      if (ball.falling || ball.respawnIn) continue;
      const distance = (x - ball.x * width) / (26 + ball.size / 2);
      lift = Math.max(lift, (ball.size + 3) * (1 - distance * distance));
    }
    return -lift;
  }

  function* travel(p: Penguin, target: number, pose: Pose = "walk", speed = p.speed) {
    const from = p.x;
    const distance = clamp(target, 16, width - 16) - from;
    if (Math.abs(distance) < 1) return;
    p.act(pose, distance < 0);
    const duration = Math.abs(distance) * 1000 / speed;
    let trail = 0;
    yield* beat(duration, t => {
      const x = from + distance * t;
      p.place(x, pose === "slide" ? slideHeight(x) : 0);
      if (pose === "slide" && t * duration >= trail) {
        spawnPuff((x + (p.left ? 8 : -8)) / width, 1, 12, 4);
        trail += 100;
      }
    });
    p.act("idle");
  }

  // 井口只容得下一只。等候时其他角色仍然可以继续活动。
  function* openHatch(p: Penguin) {
    while (atHatch) yield;
    atHatch = p;
    hatch.classList.remove("is-rattling");
    hatch.classList.add("is-open");
    spawnPuff(HATCH, 2, 16, 6);
  }

  function closeHatch() {
    atHatch = undefined;
    hatch.classList.remove("is-open");
    hatch.classList.add("is-rattling");
  }

  function* emerge(p: Penguin) {
    yield* openHatch(p);
    p.phase = "peeking";
    p.el.hidden = false;
    const left = p === skipper;
    // 探头时只露出喙尖以上的几行像素。
    const peek = p === junior ? 14 : p === analyst ? 24 : 20;
    p.act("idle", left);
    yield* beat(200, t => p.place(home, 36 - (36 - peek) * t));
    if (p === skipper) {
      for (const direction of [false, true]) {
        p.act("idle", direction);
        for (let time = 0; time < 300 && !p.rushed; time += dt) yield;
      }
    } else if (!p.rushed && p !== rico) yield* beat(250);
    p.phase = "emerging";
    const hop = p === junior ? 10 : p === analyst ? 3 : 7;
    yield* beat(p.rushed || p === rico ? 250 : 400, t => {
      p.place(home + (left ? -24 : 24) * t, peek * (1 - clamp(t * 3)) - hop * arc(t));
    });
    closeHatch();
    yield* pause(p, "crouch", 125);
    p.phase = "outside";
  }

  function* retreat(p: Penguin) {
    p.phase = "retreating";
    if (p.activity === "slide") {
      yield* travel(p, home - (p === junior ? 26 : 0), "slide", 235);
      if (p === junior) {
        yield* pause(p, "caught", 400);
        yield* travel(p, home, "walk", 72);
      }
    } else {
      const side = p.x < home ? -1 : 1;
      yield* travel(p, home + side * 26, p === analyst ? "walk" : "run", p.speed * 1.9);
    }
    yield* openHatch(p);
    p.phase = "diving";
    const from = p.x;
    p.act("crouch", from > home);
    yield* beat(350, t => p.place(from + (home - from) * clamp(t * 1.6), 36 * t * t - 10 * arc(t)));
    p.el.hidden = true;
    spawnPuff(HATCH, 3, 18, 6);
    closeHatch();
  }

  function* patrol() {
    const p = skipper;
    const sneaking = p.activity === "sneak";
    yield* travel(p, width * between(.04, .09), sneaking ? "crouch" : "walk", sneaking ? 44 : p.speed);
    yield* pause(p, "idle", 500);
    yield* pause(p, "signal", 750, false);
    if (sneaking) {
      yield* travel(p, home - 30, "run", 140);
      yield* pause(p, "crouch", 700);
      yield* travel(p, width * .07, "crouch", 48);
    } else {
      yield* travel(p, width * .14);
      yield* pause(p, "idle", 800, true);
      yield* pause(p, "lean", 500, false);
    }
  }

  function* survey() {
    const p = analyst;
    yield* travel(p, width * between(.31, .36));
    yield* pause(p, "study", 1250);
    yield* pause(p, "lean", 500, true);
    yield* travel(p, p.x + between(18, 35));
    yield* pause(p, "signal", 500);
    yield* pause(p, "study", 1500);
  }

  function* chase() {
    const p = junior;
    const x = width * between(.44, .5);
    yield* travel(p, x - 32, "run", 119);
    p.phase = "chasing";
    p.act("signal");
    yield* beat(850, t => prop(flake, x - 24 + 19 * t + 7 * arc(t), 36 - 20 * t));
    yield* travel(p, x + 9, "run", 148);
    yield* pause(p, "caught", 300, true);
    yield* beat(500, t => {
      p.place(x + 9 - 23 * t, -9 * arc(t));
      prop(flake, x - 5 - 14 * t, 16 + 12 * arc(t));
    });
    flake.style.display = "";
    spawnPuff(p.x / width, 3);
    yield* pause(p, "wave", 850);
  }

  function* surpriseFish() {
    const p = rico;
    const x = p.x;
    const dir = p.left ? -1 : 1;
    p.act("lean");
    yield* beat(500, t => prop(fish, x + dir * (6 + 20 * t), 14 * (1 - t) + 21 * arc(t)));
    spawnPuff((x + dir * 26) / width, 3);
    yield* pause(p, "caught", 400);
    yield* pause(p, "crouch", 650);
    fish.style.display = "";
    yield* pause(p, "idle", 350, !p.left);
  }

  function* hideBehind(snowman: Snowman) {
    const p = junior;
    const x = snowman.x * width;
    yield* travel(p, x, "run", 135);
    if (!getSnowmen().includes(snowman)) return;
    hidingBehind = snowman;
    p.phase = "hiding";
    p.act("crouch");
    for (const side of [-1, 1, -1]) {
      if (!getSnowmen().includes(snowman)) break;
      yield* pause(p, "crouch", 350, side < 0);
      yield* beat(250, t => p.place(x + side * 15 * t));
      yield* pause(p, "idle", 500);
      yield* beat(200, t => p.place(x + side * 15 * (1 - t)));
    }
    hidingBehind = undefined;
  }

  // 瑞哥只推静止且中间没有雪人的一对球。
  function buildPlan() {
    const balls = getBalls();
    if (isUserDragging() || performance.now() - lastActivity < 10000 || getSnowmen().length >= 4 ||
        balls.some(b => b.falling || b.respawnIn || b.vx)) return;
    const index = balls[0].x < balls[1].x ? 0 : 1;
    const ball = balls[index], other = balls[1 - index];
    if (getSnowmen().some(s => s.x > ball.x && s.x < other.x)) return;
    const reach = 16;
    const front = ball.x * width - ball.size / 2 - reach;
    if (front >= 16) return { index, ball, front, reach };
  }

  function* build(plan: NonNullable<ReturnType<typeof buildPlan>>) {
    const { index, ball, front, reach } = plan;
    yield* travel(rico, front);
    if (buildPlan()?.ball !== ball) return;
    rico.phase = "pushing";
    rico.act("push", false);
    const count = getSnowmen().length;
    while (getBalls()[index] === ball && !ball.falling && !ball.respawnIn && !isUserDragging()) {
      deps.pushBall(index, 38 * dt / 1000);
      deps.renderBalls();
      rico.place(ball.x * width - ball.size / 2 - reach);
      yield;
    }
    if (getSnowmen().length > count) {
      rico.phase = "celebrating";
      yield* pause(rico, "wave", 1000);
    }
  }

  function* goFishing() {
    yield* travel(rico, width * .63);
    rico.phase = "fishing";
    yield* surpriseFish();
  }

  function* slide(p: Penguin) {
    p.phase = "sliding";
    yield* pause(p, "crouch", 200);
    yield* travel(p, width * .84, "slide", 215);
    spawnPuff(p.x / width, 5);
  }

  function* outing(p: Penguin) {
    yield* emerge(p);
    const snowman = getSnowmen().find(s => s.x * width > home + 60 && (1 - s.x) * width >= 23);
    const plan = p === rico ? buildPlan() : undefined;
    const actions: Record<Activity, (() => Generator<void>) | undefined> = {
      patrol, sneak: patrol, survey, chase,
      hide: snowman && (() => hideBehind(snowman)),
      build: plan && (() => build(plan)),
      fish: goFishing,
      slide: () => slide(p),
    };
    yield* runBehaviour({
      role: p.role,
      previous: p.previous,
      available: name => !!actions[name] && !crew.some(q => q !== p && q.task && q.activity === name),
      interrupted: () => p.interrupted,
      perform(name) {
        p.activity = name;
        p.el.dataset.activity = name;
        return actions[name]!();
      },
      stumble: () => stumble(p),
      retreat: () => retreat(p),
    });
  }

  function* greet(p: Penguin) {
    const { pose, left, x, y } = p;
    p.el.setAttribute("data-reacting", "");
    p.place(x);
    if (p === rico && p.phase !== "fishing") yield* surpriseFish();
    else if (p === analyst) {
      yield* pause(p, "caught", 400);
      yield* pause(p, "wave", 650);
    } else {
      if (p === skipper) deps.showToast(x / width, "Smile and wave, boys!");
      yield* pause(p, "wave", 1000);
    }
    p.el.removeAttribute("data-reacting");
    p.place(x, y);
    p.act(pose, left);
  }

  function* stumble(p: Penguin) {
    p.interrupted = false;
    const x = p.x;
    p.phase = "stumbling";
    p.act("slide", p === junior);
    spawnPuff(x / width, 4);
    yield* beat(250, t => p.place(x + (p === rico ? 8 : -12) * t));
    yield* pause(p, "caught", 500);
  }

  function interrupt(p: Penguin) {
    p.reaction = undefined;
    p.el.removeAttribute("data-reacting");
    if (p === rico) fish.style.display = "";
    if (p === junior) hidingBehind = undefined;
    p.interrupted = true;
  }

  function schedule(p: Penguin, delay: number) {
    window.clearTimeout(p.timer);
    if (!reduceMotion.matches) p.timer = window.setTimeout(() => start(p), delay);
  }

  function frame(now: number) {
    if (getWidth() !== width) return restart();
    dt = clamp(now - lastTime, 1, 50);
    lastTime = now;
    for (const p of crew) {
      if (p.frozenUntil) {
        if (p.frozenUntil > now && !p.reaction) continue;
        p.el.removeAttribute("data-frozen");
        p.frozenUntil = 0;
      }
      if (p.reaction) {
        if (p.reaction.next().done) p.reaction = undefined;
      } else if (p.task?.next().done) {
        p.task = undefined;
        p.previous = p.activity;
        p.activity = undefined;
        delete p.el.dataset.activity;
        p.phase = "hidden";
        schedule(p, between(22000, 42000));
      }
    }
    if (crew.some(p => p.task)) raf = requestAnimationFrame(frame);
    else {
      raf = 0;
      squad.dataset.phase = "hidden";
    }
  }

  const isNight = () => document.documentElement.dataset.streamTheme === "night";

  function start(p: Penguin, manual = false) {
    if (p.task || isNight()) return;
    if (!getWidth() || document.hidden || isUserDragging() || (!manual && crew.filter(q => q.task).length >= 2)) {
      schedule(p, between(3000, 6000));
      return;
    }
    window.clearTimeout(p.timer);
    width = getWidth();
    home = width * HATCH;
    lastCalled = p;
    if (reduceMotion.matches) {
      p.place(home + (crew.indexOf(p) + 1) * 24);
      p.el.hidden = false;
      deps.showToast(HATCH, "微笑，挥手！");
      p.timer = window.setTimeout(() => { p.el.hidden = true; }, 1650);
      return;
    }
    p.rushed = manual && !!atHatch;
    p.task = outing(p);
    squad.dataset.phase = "active";
    if (!raf) {
      lastTime = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function onHatchClick() {
    if (isNight()) {
      hatch.classList.remove("is-rattling");
      void hatch.offsetWidth;
      hatch.classList.add("is-rattling");
      deps.showToast(HATCH, "💤 嘘…企鹅小队正在地下睡觉，天亮再来");
      return;
    }
    if (atHatch) atHatch.rushed = true;
    const first = lastCalled ? crew.indexOf(lastCalled) + 1 : 0;
    const next = [...crew.slice(first), ...crew.slice(0, first)].find(p => !p.task && p.el.hidden);
    if (next) start(next, true);
  }

  function onClick(e: MouseEvent) {
    const target = e.target as Element;
    const snowman = target.closest<HTMLElement>("[data-built-snowman]");
    if (hidingBehind && snowman && Math.abs(parseFloat(snowman.style.left) - hidingBehind.x * 100) < .01) {
      interrupt(junior);
      return;
    }
    const p = crew.find(q => q.el.contains(target));
    if (!p?.task || p.reaction) return;
    if (p === atHatch) p.rushed = true;
    else p.reaction = greet(p);
  }

  function onPointerMove(e: PointerEvent) {
    if (!raf || !finePointer.matches || e.pointerType !== "mouse") return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    let next: Penguin | undefined;
    if (Math.abs(e.clientY - rect.bottom + 22) < 36) {
      let distance = 32;
      for (const p of crew) {
        if (p.el.hidden || Math.abs(p.x - x) >= distance) continue;
        next = p;
        distance = Math.abs(p.x - x);
      }
    }
    if (near === next) return;
    near?.el.removeAttribute("data-look");
    if (!near && next?.phase === "outside" && !next.reaction && Math.hypot(e.movementX, e.movementY) > 16) {
      next.frozenUntil = performance.now() + 500;
      next.el.setAttribute("data-frozen", "");
    }
    near = next;
    near?.el.setAttribute("data-look", "");
  }

  function reset() {
    cancelAnimationFrame(raf);
    raf = 0;
    near = atHatch = lastCalled = undefined;
    hidingBehind = undefined;
    fish.style.display = flake.style.display = "";
    hatch.classList.remove("is-open", "is-rattling");
    for (const p of crew) {
      window.clearTimeout(p.timer);
      p.task = p.reaction = undefined;
      p.activity = undefined;
      delete p.el.dataset.activity;
      p.frozenUntil = 0;
      p.interrupted = false;
      p.el.removeAttribute("data-frozen");
      p.phase = "hidden";
      p.el.hidden = true;
      p.el.removeAttribute("data-look");
      p.el.removeAttribute("data-reacting");
      p.act("idle", false);
    }
    squad.dataset.phase = "hidden";
  }

  function restart() {
    reset();
    if (isNight()) return;
    schedule(skipper, 7000);
    schedule(junior, 8900);
    schedule(analyst, 15500);
    schedule(rico, 17800);
  }

  let wasNight = isNight();
  const themeObserver = new MutationObserver(() => {
    const nowNight = isNight();
    if (nowNight === wasNight) return;
    wasNight = nowNight;
    if (nowNight) {
      // 切到夜晚：取消未出动的排班，外面的企鹅陆续收队回地下休息
      for (const p of crew) {
        window.clearTimeout(p.timer);
        if (p.task) interrupt(p);
      }
    } else {
      // 天亮了：重新开始白天的巡逻与堆雪人排班
      restart();
    }
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-stream-theme"],
  });

  hatch.addEventListener("click", onHatchClick);
  stage.addEventListener("click", onClick);
  document.addEventListener("pointermove", onPointerMove);
  reduceMotion.addEventListener("change", restart);
  restart();
  return {
    notifyUserActivity() {
      lastActivity = performance.now();
      if (rico.phase === "pushing") interrupt(rico);
    },
    destroy() {
      themeObserver.disconnect();
      reset();
      hatch.removeEventListener("click", onHatchClick);
      stage.removeEventListener("click", onClick);
      document.removeEventListener("pointermove", onPointerMove);
      reduceMotion.removeEventListener("change", restart);
    },
  };
}
